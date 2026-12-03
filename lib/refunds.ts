// Shared refund rules. Deliberately NOT a "use server" module: these are plain
// helpers used by server actions (engine/api/refunds.ts) and server pages.

import { Prisma, type RefundReason, type RefundStatus } from "@prisma/client"
import { storeConfig } from "@/engine/lib/config"

const Decimal = Prisma.Decimal
type Decimal = Prisma.Decimal

export const REFUND_WINDOW_DAYS = storeConfig.refunds.windowDays

/** A request that is still being handled; only one per order at a time. */
export const OPEN_REFUND_STATUSES: RefundStatus[] = ["REQUESTED", "APPROVED"]

/** Statuses whose items count as "already being / been refunded". */
const QTY_RESERVING_STATUSES: RefundStatus[] = ["REQUESTED", "APPROVED", "REFUNDED"]

export const REFUND_REASON_LABELS: Record<RefundReason, string> = {
  DEFECTIVE: "Item is faulty or not working",
  DAMAGED_IN_DELIVERY: "Damaged in delivery",
  WRONG_ITEM: "Received the wrong item",
  NOT_AS_DESCRIBED: "Not as described",
  CHANGED_MIND: "Changed my mind",
  OTHER: "Other",
}

export const REFUND_STATUS_LABELS: Record<RefundStatus, string> = {
  REQUESTED: "Requested",
  APPROVED: "Approved",
  REJECTED: "Rejected",
  REFUNDED: "Refunded",
  CANCELLED: "Cancelled",
}

export type OrderForRefund = {
  status: string
  paymentStatus: string
  paymentMethod: string | null
  subtotal: Decimal
  discount: Decimal
  total: Decimal
  deliveredAt: Date | null
  updatedAt: Date
  items: { id: string; quantity: number; totalPrice: Decimal }[]
  refunds: {
    status: RefundStatus
    approvedAmount: Decimal | null
    items: { orderItemId: string; quantity: number }[]
  }[]
}

export function isCodOrder(order: Pick<OrderForRefund, "paymentMethod">) {
  return order.paymentMethod === "COD"
}

/** Has the customer actually paid? Card: PayHere confirmed. COD: delivered (cash collected). */
export function isOrderPaid(order: Pick<OrderForRefund, "paymentMethod" | "paymentStatus" | "status">) {
  if (order.paymentStatus === "COMPLETED") return true
  return isCodOrder(order) && order.status === "DELIVERED"
}

/** Quantity of each order item that can still be refunded. */
export function refundableQuantities(order: OrderForRefund): Map<string, number> {
  const used = new Map<string, number>()
  for (const r of order.refunds) {
    if (!QTY_RESERVING_STATUSES.includes(r.status)) continue
    for (const i of r.items) used.set(i.orderItemId, (used.get(i.orderItemId) ?? 0) + i.quantity)
  }
  return new Map(order.items.map((i) => [i.id, Math.max(i.quantity - (used.get(i.id) ?? 0), 0)]))
}

/**
 * Refund value of `qty` units of an order item: what the customer actually
 * paid for them, i.e. the line price with the order-level coupon discount
 * spread proportionally across items. Shipping is not included.
 */
export function itemRefundAmount(order: OrderForRefund, orderItemId: string, qty: number): Decimal {
  const item = order.items.find((i) => i.id === orderItemId)
  if (!item || qty <= 0) return new Decimal(0)
  const unit = item.totalPrice.div(item.quantity)
  const share = order.subtotal.gt(0)
    ? new Decimal(1).minus(order.discount.div(order.subtotal))
    : new Decimal(1)
  return unit.mul(qty).mul(share).toDecimalPlaces(2)
}

/** Money already sent back for this order. */
export function refundedTotal(order: OrderForRefund): Decimal {
  return order.refunds
    .filter((r) => r.status === "REFUNDED")
    .reduce((sum, r) => sum.plus(r.approvedAmount ?? 0), new Decimal(0))
}

/** Most that can still be refunded on this order (never more than was paid). */
export function maxRefundable(order: OrderForRefund): Decimal {
  const left = order.total.minus(refundedTotal(order))
  return left.gt(0) ? left : new Decimal(0)
}

export function deliveredDate(order: Pick<OrderForRefund, "deliveredAt" | "updatedAt">) {
  // Orders delivered before deliveredAt existed fall back to their last update.
  return order.deliveredAt ?? order.updatedAt
}

export function refundWindowEndsAt(order: Pick<OrderForRefund, "deliveredAt" | "updatedAt">) {
  return new Date(deliveredDate(order).getTime() + REFUND_WINDOW_DAYS * 24 * 60 * 60 * 1000)
}

/** Can the customer start a refund request on this order right now? */
export function customerRefundEligibility(
  order: OrderForRefund,
  now = new Date()
): { ok: true } | { ok: false; reason: string } {
  if (order.status !== "DELIVERED") {
    return { ok: false, reason: "Refunds can be requested once your order has been delivered." }
  }
  if (!isOrderPaid(order)) {
    return { ok: false, reason: "This order has no completed payment to refund." }
  }
  if (now > refundWindowEndsAt(order)) {
    return {
      ok: false,
      reason: `The ${REFUND_WINDOW_DAYS}-day refund window for this order has ended.`,
    }
  }
  if (order.refunds.some((r) => OPEN_REFUND_STATUSES.includes(r.status))) {
    return { ok: false, reason: "You already have a refund request open for this order." }
  }
  const qty = refundableQuantities(order)
  if (![...qty.values()].some((q) => q > 0)) {
    return { ok: false, reason: "Every item in this order has already been refunded." }
  }
  return { ok: true }
}

export function generateRefundNumber(): string {
  const date = new Date().toISOString().slice(0, 10).replace(/-/g, "")
  const random = Math.floor(Math.random() * 10000).toString().padStart(4, "0")
  return `RF-${date}-${random}`
}
