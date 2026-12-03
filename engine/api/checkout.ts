"use server"

import { Prisma } from "@prisma/client"
import { prisma } from "@/engine/lib/prisma"
import { createClient } from "@/engine/lib/supabase/server"
import { sendOrderConfirmationEmail, sendAdminNewOrderEmail } from "@/engine/lib/email"
import { validateCoupon } from "@/engine/api/coupons"
import { storeConfig } from "@/engine/lib/config"
import { formatVariantLabel, getVariantColour } from "@/lib/variants"
import { generatePayHereHash, formatAmount } from "@/engine/lib/payhere"

const Decimal = Prisma.Decimal
type Decimal = Prisma.Decimal
type Db = Prisma.TransactionClient | typeof prisma

function generateOrderNumber(): string {
  const date = new Date()
  const dateStr = date.toISOString().slice(0, 10).replace(/-/g, "")
  const random = Math.floor(Math.random() * 10000)
    .toString()
    .padStart(4, "0")
  return `ORD-${dateStr}-${random}`
}

type ShippingAddressInput = {
  fullName: string
  phone: string
  addressLine1: string
  addressLine2?: string | null
  city: string
  district: string
  province: string
  postalCode?: string | null
}

type CheckoutInput = {
  customerId: string
  items: { variantId: string; quantity: number }[]
  shippingAddress: ShippingAddressInput
  existingAddressId?: string | null
  couponCode?: string | null
}

type ResolvedItem = {
  variantId: string
  quantity: number
  unitPrice: Decimal
  totalPrice: Decimal
}

/**
 * Server actions are public POST endpoints, so the customerId sent by the
 * client is only accepted if it matches the signed-in session.
 */
async function isSessionCustomer(customerId: string): Promise<boolean> {
  const supabase = await createClient()
  const { data } = await supabase.auth.getUser()
  return !!data.user && data.user.id === customerId
}

/**
 * Re-fetches each variant's real price/stock/active-status from the DB and
 * recomputes line totals (and subtotal) from that — never trusts unitPrice
 * or subtotal computed on the client, since cart state (Zustand, persisted
 * to localStorage) is fully attacker-controllable.
 */
async function resolveOrderItems(
  items: { variantId: string; quantity: number }[]
): Promise<
  | { error: string; resolvedItems: null; subtotal: null }
  | { error: null; resolvedItems: ResolvedItem[]; subtotal: Decimal }
> {
  if (items.length === 0) {
    return { error: "Your cart is empty.", resolvedItems: null, subtotal: null }
  }

  const variants = await prisma.productVariant.findMany({
    where: { id: { in: items.map((i) => i.variantId) } },
  })
  const variantMap = new Map(variants.map((v) => [v.id, v]))

  const resolvedItems: ResolvedItem[] = []
  let subtotal = new Decimal(0)

  for (const item of items) {
    const variant = variantMap.get(item.variantId)

    if (!variant || !variant.isActive) {
      return {
        error: "One or more items in your cart are no longer available.",
        resolvedItems: null,
        subtotal: null,
      }
    }
    if (!Number.isInteger(item.quantity) || item.quantity < 1 || variant.stock < item.quantity) {
      return {
        error: `Only ${variant.stock} left in stock for one of the items in your cart.`,
        resolvedItems: null,
        subtotal: null,
      }
    }

    const unitPrice = variant.price
    const totalPrice = unitPrice.mul(item.quantity)
    resolvedItems.push({ variantId: item.variantId, quantity: item.quantity, unitPrice, totalPrice })
    subtotal = subtotal.add(totalPrice)
  }

  return { error: null, resolvedItems, subtotal }
}

/** Same public shipping policy the storefront displays, recomputed from the
 * server-verified subtotal instead of trusting whatever fee the client sent. */
function calculateShippingFee(subtotal: Decimal): Decimal {
  return subtotal.gte(storeConfig.shipping.freeThreshold)
    ? new Decimal(0)
    : new Decimal(storeConfig.shipping.flatRate)
}

/**
 * Re-validates a coupon server-side at order creation time — never trusts a
 * discount amount computed earlier on the client, so a stale/expired/tampered
 * code can't slip through between the checkout preview and the final submit.
 */
async function resolveDiscount(couponCode: string | null | undefined, subtotal: Decimal) {
  if (!couponCode) {
    return { discount: new Decimal(0), couponId: null as string | null, code: null as string | null, error: null as string | null }
  }

  const result = await validateCoupon(couponCode, subtotal.toNumber())
  if (!result.valid) {
    return { discount: new Decimal(0), couponId: null, code: null, error: result.error }
  }

  return {
    discount: new Decimal(result.discountAmount),
    couponId: result.coupon.id,
    code: result.coupon.code,
    error: null,
  }
}

/** Server-side pricing shared by every payment method. */
async function priceOrder(input: CheckoutInput) {
  const itemsResult = await resolveOrderItems(input.items)
  if (!itemsResult.resolvedItems) return { error: itemsResult.error } as const

  const { resolvedItems, subtotal } = itemsResult
  const shippingFee = calculateShippingFee(subtotal)

  const coupon = await resolveDiscount(input.couponCode, subtotal)
  if (coupon.error) return { error: coupon.error } as const

  const total = Decimal.max(0, subtotal.add(shippingFee).sub(coupon.discount))

  return {
    error: null,
    resolvedItems,
    subtotal,
    shippingFee,
    discount: coupon.discount,
    couponId: coupon.couponId,
    couponCode: coupon.code,
    total,
  } as const
}

/**
 * Uses a saved address only if it belongs to this customer; otherwise
 * creates a new one from the submitted fields. Returns null for an address
 * id that isn't the customer's.
 */
async function resolveShippingAddressId(
  db: Db,
  customerId: string,
  shippingAddress: ShippingAddressInput,
  existingAddressId?: string | null
): Promise<string | null> {
  if (existingAddressId) {
    const owned = await db.address.findFirst({
      where: { id: existingAddressId, customerId },
      select: { id: true },
    })
    return owned?.id ?? null
  }

  const address = await db.address.create({
    data: {
      customerId,
      fullName: shippingAddress.fullName,
      phone: shippingAddress.phone,
      addressLine1: shippingAddress.addressLine1,
      addressLine2: shippingAddress.addressLine2 || undefined,
      city: shippingAddress.city,
      district: shippingAddress.district,
      province: shippingAddress.province,
      postalCode: shippingAddress.postalCode || undefined,
    },
  })
  return address.id
}

class CheckoutError extends Error {}

export async function createCheckoutOrder(input: CheckoutInput) {
  const fail = (error: string) => ({ orderId: null, payhereOrderId: null, total: null, error })

  try {
    if (!(await isSessionCustomer(input.customerId))) {
      return fail("Your session has expired. Please sign in again.")
    }

    const priced = await priceOrder(input)
    if (priced.error !== null) return fail(priced.error)

    const orderNumber = generateOrderNumber()
    const payhereOrderId = `${orderNumber}-${Date.now()}`

    const order = await prisma.$transaction(async (tx) => {
      const addressId = await resolveShippingAddressId(
        tx,
        input.customerId,
        input.shippingAddress,
        input.existingAddressId
      )
      if (!addressId) throw new CheckoutError("Please choose a valid shipping address.")

      const created = await tx.order.create({
        data: {
          orderNumber,
          customerId: input.customerId,
          shippingAddressId: addressId,
          status: "PENDING",
          paymentStatus: "PENDING",
          subtotal: priced.subtotal,
          shippingFee: priced.shippingFee,
          discount: priced.discount,
          couponCode: priced.couponCode,
          total: priced.total,
          items: {
            create: priced.resolvedItems.map((item) => ({
              variantId: item.variantId,
              quantity: item.quantity,
              unitPrice: item.unitPrice,
              totalPrice: item.totalPrice,
            })),
          },
        },
      })

      await tx.payment.create({
        data: {
          orderId: created.id,
          payhereOrderId,
          amount: priced.total,
          currency: storeConfig.currency,
          status: "PENDING",
        },
      })

      if (priced.couponId) {
        await tx.coupon.update({
          where: { id: priced.couponId },
          data: { usedCount: { increment: 1 } },
        })
      }

      return created
    })

    // Plain number only for the client's response — the stored and charged
    // amount is the Decimal on the Payment row, which the hash route reads.
    return { orderId: order.id, payhereOrderId, total: priced.total.toNumber(), error: null }
  } catch (err) {
    if (err instanceof CheckoutError) return fail(err.message)
    console.error("Checkout order creation failed:", err)
    return fail("Failed to create order")
  }
}

// Must stay below the stale-order cleanup's 60 minutes
// (app/api/cron/cancel-stale-orders + supabase/cron), so an order can't be
// auto-cancelled while the customer is part-way through paying for it.
const RESUME_WINDOW_MINUTES = 50

/**
 * "Complete Payment" on an order that is still awaiting payment: reopens
 * PayHere for the SAME order (same total, coupon and address) instead of
 * building a new order from the cart.
 *
 * Each attempt gets a fresh PayHere order_id (`${orderNumber}-${timestamp}`)
 * because PayHere expects a new order_id per checkout attempt; the notify
 * route maps late notifications for earlier attempts back to this order.
 */
export async function resumeOrderPayment(orderId: string) {
  const fail = (error: string) => ({ error, payment: null })

  try {
    const supabase = await createClient()
    const { data } = await supabase.auth.getUser()
    if (!data.user) return fail("Your session has expired. Please sign in again.")

    const order = await prisma.order.findFirst({
      where: { id: orderId, customerId: data.user.id },
      include: {
        payment: true,
        customer: true,
        shippingAddress: true,
        items: { include: { variant: { include: { product: true } } } },
      },
    })

    if (!order || !order.payment) return fail("Order not found.")

    if (
      order.status !== "PENDING" ||
      (order.paymentStatus !== "PENDING" && order.paymentStatus !== "FAILED")
    ) {
      return fail("This order can no longer be paid. Please refresh the page.")
    }

    const ageMinutes = (Date.now() - order.createdAt.getTime()) / 60000
    if (ageMinutes > RESUME_WINDOW_MINUTES) {
      return fail("This order has expired. Please cancel it and place a new order.")
    }

    // Stock is only taken when PayHere confirms, so re-check it now.
    for (const item of order.items) {
      const { variant } = item
      if (!variant.isActive || !variant.product.isActive || variant.stock < item.quantity) {
        return fail(
          `${variant.product.name} is no longer available in that quantity. Please cancel this order and place a new one.`
        )
      }
    }

    const payhereOrderId = `${order.orderNumber}-${Date.now()}`

    await prisma.$transaction([
      prisma.payment.update({
        where: { id: order.payment.id },
        data: { payhereOrderId, status: "PENDING", statusCode: null, statusMessage: null },
      }),
      prisma.order.update({
        where: { id: order.id },
        data: { paymentStatus: "PENDING" },
      }),
    ])

    const merchantId = process.env.PAYHERE_MERCHANT_ID!
    const amount = formatAmount(Number(order.payment.amount))
    const currency = order.payment.currency
    const hash = generatePayHereHash({
      merchantId,
      orderId: payhereOrderId,
      amount,
      currency,
      merchantSecret: process.env.PAYHERE_MERCHANT_SECRET!,
    })

    return {
      error: null,
      payment: {
        sandbox: process.env.PAYHERE_SANDBOX === "true",
        merchantId,
        payhereOrderId,
        amount,
        currency,
        hash,
        items: order.items.map((i) => i.variant.product.name).join(", "),
        firstName: order.customer.firstName,
        lastName: order.customer.lastName,
        email: order.customer.email,
        phone: order.shippingAddress.phone,
        address: order.shippingAddress.addressLine1,
        city: order.shippingAddress.city,
      },
    }
  } catch (err) {
    console.error("Resume payment failed:", err)
    return fail("Could not restart the payment. Please try again.")
  }
}

/**
 * Cash on Delivery — unlike the card flow, there's no payment gateway
 * webhook to confirm the order later, so this creates the order as
 * PROCESSING / payment PENDING, decrements stock, and sends both
 * confirmation emails synchronously.
 */
export async function createCODOrder(input: CheckoutInput) {
  const fail = (error: string) => ({ orderId: null, error })

  try {
    if (!storeConfig.paymentMethods.includes("CASH_ON_DELIVERY")) {
      return fail("Cash on Delivery is not available.")
    }
    if (!(await isSessionCustomer(input.customerId))) {
      return fail("Your session has expired. Please sign in again.")
    }

    const priced = await priceOrder(input)
    if (priced.error !== null) return fail(priced.error)

    const orderNumber = generateOrderNumber()

    const order = await prisma.$transaction(async (tx) => {
      const addressId = await resolveShippingAddressId(
        tx,
        input.customerId,
        input.shippingAddress,
        input.existingAddressId
      )
      if (!addressId) throw new CheckoutError("Please choose a valid shipping address.")

      // COD has no payment webhook to decrement stock later, so it happens
      // here. The stock >= qty guard makes it atomic: if a concurrent order
      // took the last units, the update matches nothing and the whole
      // transaction rolls back instead of overselling.
      for (const item of priced.resolvedItems) {
        const { count } = await tx.productVariant.updateMany({
          where: { id: item.variantId, isActive: true, stock: { gte: item.quantity } },
          data: { stock: { decrement: item.quantity } },
        })
        if (count === 0) {
          throw new CheckoutError("One of the items in your cart just sold out. Please review your cart.")
        }
      }

      const created = await tx.order.create({
        data: {
          orderNumber,
          customerId: input.customerId,
          shippingAddressId: addressId,
          status: "PROCESSING",
          paymentStatus: "PENDING",
          paymentMethod: "COD",
          subtotal: priced.subtotal,
          shippingFee: priced.shippingFee,
          discount: priced.discount,
          couponCode: priced.couponCode,
          total: priced.total,
          items: {
            create: priced.resolvedItems.map((item) => ({
              variantId: item.variantId,
              quantity: item.quantity,
              unitPrice: item.unitPrice,
              totalPrice: item.totalPrice,
            })),
          },
        },
      })

      if (priced.couponId) {
        await tx.coupon.update({
          where: { id: priced.couponId },
          data: { usedCount: { increment: 1 } },
        })
      }

      return created
    })

    const fullOrder = await prisma.order.findUnique({
      where: { id: order.id },
      include: {
        customer: true,
        shippingAddress: true,
        items: {
          include: {
            variant: { include: { product: true } },
          },
        },
      },
    })

    if (fullOrder) {
      // Email templates take plain numbers; conversion happens only here at
      // the rendering boundary, after all arithmetic was done in Decimal.
      const emailItems = fullOrder.items.map((item) => ({
        productName: item.variant.product.name,
        size: formatVariantLabel(item.variant.attributes),
        colour: getVariantColour(item.variant.attributes),
        quantity: item.quantity,
        unitPrice: item.unitPrice.toNumber(),
        totalPrice: item.totalPrice.toNumber(),
      }))
      const emailShippingAddress = {
        fullName: fullOrder.shippingAddress.fullName,
        addressLine1: fullOrder.shippingAddress.addressLine1,
        addressLine2: fullOrder.shippingAddress.addressLine2,
        city: fullOrder.shippingAddress.city,
        district: fullOrder.shippingAddress.district,
        phone: fullOrder.shippingAddress.phone,
      }
      const customerName = `${fullOrder.customer.firstName} ${fullOrder.customer.lastName}`

      await sendOrderConfirmationEmail({
        to: fullOrder.customer.email,
        orderNumber: fullOrder.orderNumber,
        customerName,
        items: emailItems,
        subtotal: fullOrder.subtotal.toNumber(),
        shippingFee: fullOrder.shippingFee.toNumber(),
        total: fullOrder.total.toNumber(),
        shippingAddress: emailShippingAddress,
      })

      await sendAdminNewOrderEmail({
        orderId: fullOrder.id,
        orderNumber: fullOrder.orderNumber,
        customerName,
        customerEmail: fullOrder.customer.email,
        customerPhone: fullOrder.customer.phone ?? fullOrder.shippingAddress.phone,
        paymentMethod: "COD",
        items: emailItems,
        total: fullOrder.total.toNumber(),
        shippingAddress: emailShippingAddress,
      })
    }

    return { orderId: order.id, error: null }
  } catch (err) {
    if (err instanceof CheckoutError) return fail(err.message)
    console.error("COD order creation failed:", err)
    return fail("Failed to create order")
  }
}
