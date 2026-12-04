"use server"

import { Prisma, type RefundReason } from "@prisma/client"
import { revalidatePath } from "next/cache"
import { prisma } from "@/engine/lib/prisma"
import { createClient } from "@/engine/lib/supabase/server"
import { requireAdmin } from "@/lib/admin-auth"
import { storeConfig } from "@/engine/lib/config"
import { sendAdminRefundRequestEmail, sendRefundUpdateEmail } from "@/engine/lib/email"
import { createAdminClient, REFUND_EVIDENCE_BUCKET } from "@/engine/lib/supabase/admin"
import {
  ALLOWED_REFUND_PHOTO_TYPES,
  MAX_REFUND_PHOTOS,
  MAX_REFUND_PHOTO_BYTES,
  PHOTO_REQUIRED_REASONS,
} from "@/lib/refund-photos"
import {
  REFUND_REASON_LABELS,
  customerRefundEligibility,
  generateRefundNumber,
  isCodOrder,
  isOrderPaid,
  itemRefundAmount,
  maxRefundable,
  refundableQuantities,
  refundedTotal,
} from "@/lib/refunds"

const Decimal = Prisma.Decimal
type Decimal = Prisma.Decimal

type Result = { ok: true; refundId?: string } | { ok: false; error: string }
const fail = (error: string): Result => ({ ok: false, error })

function formatMoney(amount: Decimal | number) {
  return new Intl.NumberFormat(storeConfig.locale, {
    style: "currency",
    currency: storeConfig.currency,
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(Number(amount))
}

function text(formData: FormData, key: string, max = 500) {
  return String(formData.get(key) ?? "").trim().slice(0, max)
}

function parseAmount(value: string): Decimal | null {
  const clean = value.replace(/,/g, "").trim()
  if (!/^\d+(\.\d{1,2})?$/.test(clean)) return null
  const d = new Decimal(clean)
  return d.gt(0) ? d : null
}

const orderInclude = {
  items: { include: { variant: { include: { product: true } } } },
  refunds: { include: { items: true } },
  customer: true,
} satisfies Prisma.OrderInclude

function revalidateRefundPaths(orderId: string, refundId?: string) {
  revalidatePath("/account/orders")
  revalidatePath(`/account/orders/${orderId}`)
  revalidatePath("/admin/refunds")
  if (refundId) revalidatePath(`/admin/refunds/${refundId}`)
  revalidatePath(`/admin/orders/${orderId}`)
}

/** Reads qty_<orderItemId> fields and turns them into priced refund lines. */
function readLines(
  formData: FormData,
  order: Prisma.OrderGetPayload<{ include: typeof orderInclude }>
): { lines: { orderItemId: string; quantity: number; amount: Decimal }[] } | { error: string } {
  const left = refundableQuantities(order)
  const lines: { orderItemId: string; quantity: number; amount: Decimal }[] = []
  for (const item of order.items) {
    const raw = formData.get(`qty_${item.id}`)
    const qty = raw === null || raw === "" ? 0 : Number(raw)
    if (!Number.isInteger(qty) || qty < 0) return { error: "Please enter a valid quantity." }
    if (qty === 0) continue
    if (qty > (left.get(item.id) ?? 0)) {
      return { error: `You can refund at most ${left.get(item.id) ?? 0} of ${item.variant.product.name}.` }
    }
    lines.push({ orderItemId: item.id, quantity: qty, amount: itemRefundAmount(order, item.id, qty) })
  }
  if (lines.length === 0) return { error: "Choose at least one item to refund." }
  return { lines }
}

// ─── Customer ──────────────────────────────────────────────────

export async function requestRefund(formData: FormData): Promise<Result> {
  try {
    const supabase = await createClient()
    const { data } = await supabase.auth.getUser()
    if (!data.user) return fail("Please sign in again.")

    const orderId = text(formData, "orderId", 100)
    const order = await prisma.order.findFirst({
      where: { id: orderId, customerId: data.user.id },
      include: orderInclude,
    })
    if (!order) return fail("Order not found.")

    const eligibility = customerRefundEligibility(order)
    if (!eligibility.ok) return fail(eligibility.reason)

    const reason = text(formData, "reason", 50) as RefundReason
    if (!(reason in REFUND_REASON_LABELS)) return fail("Please choose a reason.")
    const details = text(formData, "details", 2000)
    if (reason === "OTHER" && !details) return fail("Please tell us a little about the problem.")

    const read = readLines(formData, order)
    if ("error" in read) return fail(read.error)

    let requested = read.lines.reduce((s, l) => s.plus(l.amount), new Decimal(0))
    const cap = maxRefundable(order)
    if (requested.gt(cap)) requested = cap

    const cod = isCodOrder(order)
    const bank = {
      bankName: text(formData, "bankName", 100),
      bankBranch: text(formData, "bankBranch", 100),
      bankAccountName: text(formData, "bankAccountName", 100),
      bankAccountNumber: text(formData, "bankAccountNumber", 40).replace(/[\s-]/g, ""),
    }
    if (cod) {
      if (!bank.bankName || !bank.bankAccountName || !bank.bankAccountNumber) {
        return fail("Please enter your bank name, account name and account number so we can transfer your refund.")
      }
      if (!/^\d{6,20}$/.test(bank.bankAccountNumber)) {
        return fail("Please check the account number (digits only).")
      }
    }

    // ── Evidence photos ──
    const photos = formData
      .getAll("photos")
      .filter((f): f is File => typeof f === "object" && f !== null && "size" in f && (f as File).size > 0)
    if (PHOTO_REQUIRED_REASONS.includes(reason) && photos.length === 0) {
      return fail("Please add at least one photo showing the problem.")
    }
    if (photos.length > MAX_REFUND_PHOTOS) return fail(`You can attach up to ${MAX_REFUND_PHOTOS} photos.`)
    for (const p of photos) {
      if (!ALLOWED_REFUND_PHOTO_TYPES.includes(p.type)) return fail("Photos must be JPG, PNG or WebP images.")
      if (p.size > MAX_REFUND_PHOTO_BYTES) return fail("One of the photos is too large. Please try a smaller one.")
    }

    const refundNumber = generateRefundNumber()
    const uploaded: string[] = []
    const storage = photos.length > 0 ? createAdminClient().storage.from(REFUND_EVIDENCE_BUCKET) : null
    const removeUploaded = async () => {
      if (storage && uploaded.length) await storage.remove(uploaded).catch(() => {})
    }

    if (storage) {
      for (const [i, p] of photos.entries()) {
        const ext = p.type === "image/png" ? "png" : p.type === "image/webp" ? "webp" : "jpg"
        // Path never contains anything the customer typed.
        const path = `${order.customerId}/${refundNumber}/${i + 1}-${Date.now()}.${ext}`
        const { error } = await storage.upload(path, p, { contentType: p.type, upsert: false })
        if (error) {
          console.error("Refund photo upload failed:", error)
          await removeUploaded()
          return fail("We couldn't upload your photos. Please check your connection and try again.")
        }
        uploaded.push(path)
      }
    }

    const refund = await prisma.refund
      .create({
      data: {
        refundNumber,
        photoPaths: uploaded,
        orderId: order.id,
        customerId: order.customerId,
        reason,
        details: details || null,
        method: cod ? "BANK_TRANSFER" : "PAYHERE",
        requestedAmount: requested,
        ...(cod
          ? {
              bankName: bank.bankName,
              bankBranch: bank.bankBranch || null,
              bankAccountName: bank.bankAccountName,
              bankAccountNumber: bank.bankAccountNumber,
            }
          : {}),
        items: { create: read.lines },
      },
    })
      .catch(async (err) => {
        // Don't leave orphaned photos if the database write fails.
        await removeUploaded()
        throw err
      })

    const customerName = `${order.customer.firstName} ${order.customer.lastName}`
    await Promise.all([
      sendRefundUpdateEmail({
        to: order.customer.email,
        customerName,
        orderId: order.id,
        orderNumber: order.orderNumber,
        refundNumber: refund.refundNumber,
        status: "REQUESTED",
        amount: formatMoney(requested),
        method: refund.method,
      }),
      sendAdminRefundRequestEmail({
        refundId: refund.id,
        refundNumber: refund.refundNumber,
        orderNumber: order.orderNumber,
        customerName,
        amount: formatMoney(requested),
        reason: REFUND_REASON_LABELS[reason],
      }),
    ])

    revalidateRefundPaths(order.id, refund.id)
    return { ok: true, refundId: refund.id }
  } catch (err) {
    console.error("Refund request failed:", err)
    return fail("Could not submit your request. Please try again.")
  }
}

export async function cancelRefundRequest(refundId: string): Promise<Result> {
  const supabase = await createClient()
  const { data } = await supabase.auth.getUser()
  if (!data.user) return fail("Please sign in again.")

  const refund = await prisma.refund.findFirst({
    where: { id: refundId, customerId: data.user.id },
    select: { orderId: true },
  })
  if (!refund) return fail("Refund request not found.")

  // Only while nobody has acted on it yet.
  const { count } = await prisma.refund.updateMany({
    where: { id: refundId, customerId: data.user.id, status: "REQUESTED" },
    data: { status: "CANCELLED", bankName: null, bankBranch: null, bankAccountName: null, bankAccountNumber: null },
  })
  if (count === 0) return fail("This request is already being processed and can't be cancelled.")

  revalidateRefundPaths(refund.orderId, refundId)
  return { ok: true }
}

// ─── Admin ─────────────────────────────────────────────────────

async function loadRefundForAdmin(refundId: string) {
  return prisma.refund.findUnique({
    where: { id: refundId },
    include: {
      items: { include: { orderItem: true } },
      order: { include: orderInclude },
    },
  })
}

async function notifyCustomer(
  refund: NonNullable<Awaited<ReturnType<typeof loadRefundForAdmin>>>,
  status: "APPROVED" | "REJECTED" | "REFUNDED",
  amount: Decimal,
  note: string | null
) {
  await sendRefundUpdateEmail({
    to: refund.order.customer.email,
    customerName: `${refund.order.customer.firstName} ${refund.order.customer.lastName}`,
    orderId: refund.orderId,
    orderNumber: refund.order.orderNumber,
    refundNumber: refund.refundNumber,
    status,
    amount: formatMoney(amount),
    note,
    method: refund.method,
  })
}

export async function adminApproveRefund(refundId: string, formData: FormData): Promise<Result> {
  await requireAdmin()
  try {
    const refund = await loadRefundForAdmin(refundId)
    if (!refund) return fail("Refund not found.")
    if (refund.status !== "REQUESTED") return fail("Only new requests can be approved.")

    const amount = parseAmount(text(formData, "amount", 20))
    if (!amount) return fail("Enter a valid refund amount.")
    const cap = maxRefundable(refund.order)
    if (amount.gt(cap)) return fail(`The most you can refund on this order is ${formatMoney(cap)}.`)
    const note = text(formData, "note", 1000) || null

    const { count } = await prisma.refund.updateMany({
      where: { id: refundId, status: "REQUESTED" },
      data: { status: "APPROVED", approvedAmount: amount, approvedAt: new Date(), adminNote: note },
    })
    if (count === 0) return fail("This request changed in the meantime. Please refresh.")

    await notifyCustomer(refund, "APPROVED", amount, note)
    revalidateRefundPaths(refund.orderId, refundId)
    return { ok: true }
  } catch (err) {
    console.error("Approve refund failed:", err)
    return fail("Could not approve the refund.")
  }
}

export async function adminRejectRefund(refundId: string, formData: FormData): Promise<Result> {
  await requireAdmin()
  try {
    const refund = await loadRefundForAdmin(refundId)
    if (!refund) return fail("Refund not found.")
    const note = text(formData, "note", 1000)
    if (!note) return fail("Please give the customer a reason.")

    const { count } = await prisma.refund.updateMany({
      where: { id: refundId, status: { in: ["REQUESTED", "APPROVED"] } },
      data: {
        status: "REJECTED",
        adminNote: note,
        bankName: null,
        bankBranch: null,
        bankAccountName: null,
        bankAccountNumber: null,
      },
    })
    if (count === 0) return fail("This refund can no longer be rejected.")

    await notifyCustomer(refund, "REJECTED", refund.approvedAmount ?? refund.requestedAmount, note)
    revalidateRefundPaths(refund.orderId, refundId)
    return { ok: true }
  } catch (err) {
    console.error("Reject refund failed:", err)
    return fail("Could not reject the refund.")
  }
}

/** Record that the money has been sent (PayHere portal / bank transfer). */
export async function adminCompleteRefund(refundId: string, formData: FormData): Promise<Result> {
  await requireAdmin()
  try {
    const refund = await loadRefundForAdmin(refundId)
    if (!refund) return fail("Refund not found.")
    if (refund.status !== "APPROVED" || !refund.approvedAmount) {
      return fail("Approve the refund before marking it as sent.")
    }

    const reference = text(formData, "reference", 120)
    if (!reference) {
      return fail(
        refund.method === "PAYHERE"
          ? "Enter the PayHere refund number."
          : "Enter the bank transfer reference."
      )
    }
    const restock = formData.get("restock") === "on"
    const note = text(formData, "note", 1000) || refund.adminNote

    const cap = maxRefundable(refund.order)
    if (refund.approvedAmount.gt(cap)) {
      return fail(`This would refund more than was paid. At most ${formatMoney(cap)} is left on this order.`)
    }

    const done = await prisma.$transaction(async (tx) => {
      const { count } = await tx.refund.updateMany({
        where: { id: refundId, status: "APPROVED" },
        data: {
          status: "REFUNDED",
          refundedAt: new Date(),
          reference,
          restocked: restock,
          adminNote: note,
          // Bank details are only needed to make the transfer.
          bankName: null,
          bankBranch: null,
          bankAccountName: null,
          bankAccountNumber: null,
        },
      })
      if (count === 0) return false

      if (restock) {
        for (const item of refund.items) {
          await tx.productVariant.update({
            where: { id: item.orderItem.variantId },
            data: { stock: { increment: item.quantity } },
          })
        }
      }

      // Whole order paid back → mark the order itself refunded.
      const after = refundedTotal(refund.order).plus(refund.approvedAmount!)
      if (after.gte(refund.order.total)) {
        await tx.order.update({ where: { id: refund.orderId }, data: { status: "REFUNDED" } })
      }
      return true
    })
    if (!done) return fail("This refund changed in the meantime. Please refresh.")

    await notifyCustomer(refund, "REFUNDED", refund.approvedAmount, note)
    revalidateRefundPaths(refund.orderId, refundId)
    return { ok: true }
  } catch (err) {
    console.error("Complete refund failed:", err)
    return fail("Could not record the refund.")
  }
}

/**
 * Admin starts a refund themselves (e.g. a paid order you had to cancel, or a
 * goodwill refund). Created as APPROVED, then completed like any other.
 */
export async function adminCreateRefund(orderId: string, formData: FormData): Promise<Result> {
  await requireAdmin()
  try {
    const order = await prisma.order.findUnique({ where: { id: orderId }, include: orderInclude })
    if (!order) return fail("Order not found.")
    if (!isOrderPaid(order)) return fail("This order has no completed payment to refund.")
    if (order.refunds.some((r) => r.status === "REQUESTED" || r.status === "APPROVED")) {
      return fail("This order already has an open refund. Finish that one first.")
    }

    const read = readLines(formData, order)
    if ("error" in read) return fail(read.error)

    const calculated = read.lines.reduce((s, l) => s.plus(l.amount), new Decimal(0))
    const override = text(formData, "amount", 20)
    const amount = override ? parseAmount(override) : calculated
    if (!amount) return fail("Enter a valid refund amount.")
    const cap = maxRefundable(order)
    if (amount.gt(cap)) return fail(`The most you can refund on this order is ${formatMoney(cap)}.`)

    const reason = (text(formData, "reason", 50) || "OTHER") as RefundReason
    if (!(reason in REFUND_REASON_LABELS)) return fail("Please choose a reason.")
    const note = text(formData, "note", 1000) || null
    const cod = isCodOrder(order)

    const refund = await prisma.refund.create({
      data: {
        refundNumber: generateRefundNumber(),
        orderId: order.id,
        customerId: order.customerId,
        status: "APPROVED",
        reason,
        details: text(formData, "details", 2000) || null,
        method: cod ? "BANK_TRANSFER" : "PAYHERE",
        requestedAmount: calculated,
        approvedAmount: amount,
        approvedAt: new Date(),
        adminNote: note,
        items: { create: read.lines },
      },
    })

    revalidateRefundPaths(order.id, refund.id)
    return { ok: true, refundId: refund.id }
  } catch (err) {
    console.error("Create refund failed:", err)
    return fail("Could not create the refund.")
  }
}
