import { resend, FROM_EMAIL } from "@/engine/lib/resend"
import { OrderConfirmationEmail } from "@/engine/emails/OrderConfirmationEmail"
import { ShippingUpdateEmail } from "@/engine/emails/ShippingUpdateEmail"
import { AdminNewOrderEmail } from "@/engine/emails/AdminNewOrderEmail"
import { absoluteUrl } from "@/engine/lib/seo"
import * as React from "react"
import { render } from "react-email"

type OrderItem = {
  productName: string
  size: string
  colour: string
  quantity: number
  unitPrice: number
  totalPrice: number
}

export async function sendOrderConfirmationEmail({
  to,
  orderNumber,
  customerName,
  items,
  subtotal,
  shippingFee,
  total,
  shippingAddress,
}: {
  to: string
  orderNumber: string
  customerName: string
  items: OrderItem[]
  subtotal: number
  shippingFee: number
  total: number
  shippingAddress: {
    fullName: string
    addressLine1: string
    addressLine2?: string | null
    city: string
    district: string
    phone: string
  }
}) {
  try {
    const html = await render(
      React.createElement(OrderConfirmationEmail, {
        orderNumber,
        customerName,
        items,
        subtotal,
        shippingFee,
        total,
        shippingAddress,
      })
    )

    await resend.emails.send({
      from: FROM_EMAIL,
      to,
      subject: `Order Confirmed — ${orderNumber}`,
      html,
    })

    console.log(`Order confirmation email sent to ${to}`)
  } catch (err) {
    console.error("Failed to send order confirmation email:", err)
  }
}

export async function sendShippingUpdateEmail({
  to,
  orderNumber,
  customerName,
  storeName,
}: {
  to: string
  orderNumber: string
  customerName: string
  storeName: string
}) {
  try {
    const html = await render(
      React.createElement(ShippingUpdateEmail, {
        orderNumber,
        customerName,
        storeName,
      })
    )

    await resend.emails.send({
      from: FROM_EMAIL,
      to,
      subject: `Your Order is on Its Way — ${orderNumber}`,
      html,
    })

    console.log(`Shipping update email sent to ${to}`)
  } catch (err) {
    console.error("Failed to send shipping update email:", err)
  }
}

export async function sendAdminNewOrderEmail({
  orderId,
  orderNumber,
  customerName,
  customerEmail,
  customerPhone,
  paymentMethod,
  items,
  total,
  shippingAddress,
}: {
  orderId: string
  orderNumber: string
  customerName: string
  customerEmail: string
  customerPhone: string
  paymentMethod: string
  items: OrderItem[]
  total: number
  shippingAddress: {
    fullName: string
    addressLine1: string
    addressLine2?: string | null
    city: string
    district: string
    phone: string
  }
}) {
  const to = process.env.ADMIN_NOTIFICATION_EMAIL

  if (!to) {
    console.warn(
      "ADMIN_NOTIFICATION_EMAIL is not set — skipping new-order notification.",
    )
    return
  }

  try {
    const html = await render(
      React.createElement(AdminNewOrderEmail, {
        orderNumber,
        orderUrl: absoluteUrl(`/admin/orders/${orderId}`),
        customerName,
        customerEmail,
        customerPhone,
        paymentMethod,
        items,
        total,
        shippingAddress,
      })
    )

    await resend.emails.send({
      from: FROM_EMAIL,
      to,
      subject: `New Order — ${orderNumber}${paymentMethod === "COD" ? " (COD)" : ""}`,
      html,
    })

    console.log(`Admin new-order notification sent for ${orderNumber}`)
  } catch (err) {
    console.error("Failed to send admin new-order notification:", err)
  }
}

// ─── Refunds ───────────────────────────────────────────────────
// Plain HTML on purpose: short transactional notices, no template needed.

function escapeHtml(value: string) {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
}

function refundEmailHtml(title: string, lines: string[], linkPath: string, linkLabel: string) {
  return `<!doctype html><html><body style="margin:0;background:#f4f4f5;font-family:Arial,Helvetica,sans-serif;color:#18181b">
  <div style="max-width:560px;margin:0 auto;padding:32px 24px">
    <div style="background:#ffffff;border:1px solid #e4e4e7;border-radius:8px;padding:28px">
      <h1 style="margin:0 0 16px;font-size:20px">${escapeHtml(title)}</h1>
      ${lines.map((l) => `<p style="margin:0 0 12px;font-size:14px;line-height:1.6">${l}</p>`).join("")}
      <p style="margin:24px 0 0"><a href="${absoluteUrl(linkPath)}" style="display:inline-block;background:#f97316;color:#111111;text-decoration:none;font-weight:bold;font-size:14px;padding:10px 18px;border-radius:6px">${escapeHtml(linkLabel)}</a></p>
    </div>
  </div></body></html>`
}

export async function sendRefundUpdateEmail({
  to,
  customerName,
  orderId,
  orderNumber,
  refundNumber,
  status,
  amount,
  note,
  method,
}: {
  to: string
  customerName: string
  orderId: string
  orderNumber: string
  refundNumber: string
  status: "REQUESTED" | "APPROVED" | "REJECTED" | "REFUNDED"
  amount: string
  note?: string | null
  method: "PAYHERE" | "BANK_TRANSFER"
}) {
  const name = escapeHtml(customerName)
  const ref = `<strong>${escapeHtml(refundNumber)}</strong> (order ${escapeHtml(orderNumber)})`
  const noteLine = note ? [`<em>Note from us:</em> ${escapeHtml(note)}`] : []
  const content = {
    REQUESTED: {
      subject: `Refund request received: ${refundNumber}`,
      title: "We've received your refund request",
      lines: [`Hi ${name},`, `Your refund request ${ref} for ${escapeHtml(amount)} is with our team. We'll review it and get back to you, usually within 2 business days.`],
    },
    APPROVED: {
      subject: `Refund approved: ${refundNumber}`,
      title: "Your refund has been approved",
      lines: [
        `Hi ${name},`,
        `Good news: your refund ${ref} for <strong>${escapeHtml(amount)}</strong> has been approved.`,
        "If we need the item back, we'll contact you to arrange the return. Your money will be sent once that's done.",
        ...noteLine,
      ],
    },
    REJECTED: {
      subject: `Update on your refund request: ${refundNumber}`,
      title: "We couldn't approve your refund request",
      lines: [`Hi ${name},`, `Unfortunately we couldn't approve refund request ${ref}.`, ...noteLine, "If you have questions, just reply to this email."],
    },
    REFUNDED: {
      subject: `Refund sent: ${refundNumber}`,
      title: "Your refund has been sent",
      lines: [
        `Hi ${name},`,
        `We've sent your refund ${ref} of <strong>${escapeHtml(amount)}</strong> ${
          method === "PAYHERE" ? "to your original card." : "to the bank account you gave us."
        }`,
        method === "PAYHERE"
          ? "Card refunds usually appear on your statement within 7 to 14 business days, depending on your bank."
          : "Bank transfers usually arrive within 1 to 3 business days.",
        ...noteLine,
      ],
    },
  }[status]

  try {
    await resend.emails.send({
      from: FROM_EMAIL,
      to,
      subject: content.subject,
      html: refundEmailHtml(content.title, content.lines, `/account/orders/${orderId}`, "View your order"),
    })
    console.log(`Refund ${status} email sent to ${to}`)
  } catch (err) {
    console.error("Failed to send refund email:", err)
  }
}

export async function sendAdminRefundRequestEmail({
  refundId,
  refundNumber,
  orderNumber,
  customerName,
  amount,
  reason,
}: {
  refundId: string
  refundNumber: string
  orderNumber: string
  customerName: string
  amount: string
  reason: string
}) {
  const to = process.env.ADMIN_NOTIFICATION_EMAIL
  if (!to) {
    console.warn("ADMIN_NOTIFICATION_EMAIL is not set — skipping refund request notification.")
    return
  }
  try {
    await resend.emails.send({
      from: FROM_EMAIL,
      to,
      subject: `New refund request ${refundNumber} (${orderNumber})`,
      html: refundEmailHtml(
        "New refund request",
        [
          `<strong>${escapeHtml(customerName)}</strong> requested a refund of <strong>${escapeHtml(amount)}</strong> on order ${escapeHtml(orderNumber)}.`,
          `Reason: ${escapeHtml(reason)}`,
        ],
        `/admin/refunds/${refundId}`,
        "Review request"
      ),
    })
  } catch (err) {
    console.error("Failed to send admin refund notification:", err)
  }
}

