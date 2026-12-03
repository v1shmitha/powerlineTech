import {
  Check,
  ClipboardCheck,
  CreditCard,
  Banknote,
  PackageSearch,
  Truck,
  Home,
  XCircle,
  RotateCcw,
  Clock,
  type LucideIcon,
} from "lucide-react"
import Link from "next/link"
import { ResumeOrderButton } from "@/engine/components/account/ResumeOrderButton"
import { ConfirmDeliveredButton } from "@/engine/components/account/ConfirmDeliveredButton"

// Keep in sync with AUTO_DELIVER_AFTER_DAYS in app/api/cron/auto-deliver-orders
// and supabase/cron/auto-deliver-orders.sql.
export const AUTO_DELIVER_AFTER_DAYS = 7

type OrderStatus = "PENDING" | "PROCESSING" | "SHIPPED" | "DELIVERED" | "CANCELLED" | "REFUNDED"
type PaymentStatus = "PENDING" | "COMPLETED" | "FAILED" | "CANCELLED" | "CHARGEDBACK"

type StepState = "done" | "current" | "upcoming" | "error"

type Step = {
  key: string
  title: string
  description: string
  icon: LucideIcon
  state: StepState
  date?: Date | null
}

function formatDate(d: Date) {
  return new Date(d).toLocaleString("en-LK", {
    month: "short",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
  })
}

/**
 * Customer-facing order progress: Placed → Payment → Preparing → Shipped → Delivered,
 * with cancelled / refunded / failed-payment endings.
 *
 * Only "placed" (createdAt) and "paid" (Payment.notifyReceivedAt) have exact
 * timestamps; later steps show the date of the last update while they are current.
 */
export function OrderStatusTimeline({
  orderId,
  status,
  paymentStatus,
  paymentMethod,
  createdAt,
  updatedAt,
  paidAt,
  shippedAt,
  deliveredAt,
  canResume,
}: {
  orderId: string
  status: OrderStatus
  paymentStatus: PaymentStatus
  paymentMethod: string | null
  createdAt: Date
  updatedAt: Date
  paidAt: Date | null
  shippedAt?: Date | null
  deliveredAt?: Date | null
  canResume: boolean
}) {
  const isCod = paymentMethod === "COD"
  const paid = paymentStatus === "COMPLETED"

  // How far the order got: 0 placed, 1 payment, 2 preparing, 3 shipped, 4 delivered
  const progress =
    status === "DELIVERED" ? 4
    : status === "SHIPPED" ? 3
    : status === "PROCESSING" ? 2
    : paid ? 2
    : 1

  const stateFor = (index: number): StepState =>
    index < progress ? "done" : index === progress ? "current" : "upcoming"

  const paymentFailed = paymentStatus === "FAILED"

  let steps: Step[] = [
    {
      key: "placed",
      title: "Order placed",
      description: "We've received your order.",
      icon: ClipboardCheck,
      state: "done",
      date: createdAt,
    },
    isCod
      ? {
          key: "payment",
          title: "Cash on delivery",
          description: "You'll pay the courier when your order arrives.",
          icon: Banknote,
          state: progress > 1 ? "done" : "current",
          date: progress > 1 ? createdAt : null,
        }
      : {
          key: "payment",
          title: paid ? "Payment confirmed" : paymentFailed ? "Payment failed" : "Awaiting payment",
          description: paid
            ? "Your card payment was received."
            : paymentFailed
              ? "Your payment didn't go through. You haven't been charged."
              : "Complete your payment so we can start preparing your order.",
          icon: CreditCard,
          state: paid ? "done" : paymentFailed ? "error" : "current",
          date: paid ? (paidAt ?? null) : null,
        },
    {
      key: "processing",
      title: "Preparing your order",
      description: "We're checking, testing and packing your items.",
      icon: PackageSearch,
      state: stateFor(2),
      date: progress === 2 ? updatedAt : null,
    },
    {
      key: "shipped",
      title: "Shipped",
      description: "Your order is on its way with our courier.",
      icon: Truck,
      state: stateFor(3),
      date: progress >= 3 ? (shippedAt ?? (progress === 3 ? updatedAt : null)) : null,
    },
    {
      key: "delivered",
      title: "Delivered",
      description: isCod ? "Delivered and paid. Enjoy your new gear!" : "Delivered. Enjoy your new gear!",
      icon: Home,
      state: progress === 4 ? "done" : "upcoming",
      date: progress === 4 ? (deliveredAt ?? updatedAt) : null,
    },
  ]

  // Terminal endings replace everything after the point the order reached.
  if (status === "CANCELLED" || status === "REFUNDED" || paymentStatus === "CHARGEDBACK") {
    const reached = steps.slice(0, Math.min(progress, steps.length)).map((s) =>
      s.state === "current" ? { ...s, state: "done" as const } : s
    )
    // An unpaid card order never got past "payment"
    const kept = !isCod && !paid ? reached.filter((s) => s.key === "placed") : reached
    const ending: Step =
      status === "REFUNDED" || paymentStatus === "CHARGEDBACK"
        ? {
            key: "refunded",
            title: "Refunded",
            description: "This order was refunded to your original payment method.",
            icon: RotateCcw,
            state: "error",
            date: updatedAt,
          }
        : {
            key: "cancelled",
            title: "Order cancelled",
            description: paid
              ? "This order was cancelled. Your refund will be processed to your original payment method."
              : "This order was cancelled. You haven't been charged.",
            icon: XCircle,
            state: "error",
            date: updatedAt,
          }
    steps = [...kept, ending]
  }

  const current = steps.find((s) => s.state === "current" || s.state === "error") ?? steps[steps.length - 1]
  const showPayAction = !isCod && !paid && canResume && (status === "PENDING")
  const showDeliveryActions = status === "SHIPPED"

  return (
    <section className="mb-8 rounded-lg border border-border bg-card p-5 md:p-6">
      {/* Summary: what's happening right now */}
      <div className="mb-6 flex flex-col gap-4 border-b border-border pb-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-start gap-3">
          <span
            className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
              current.state === "error"
                ? "bg-red-500/15 text-red-400"
                : current.key === "delivered"
                  ? "bg-emerald-500/15 text-emerald-400"
                  : "bg-primary/15 text-primary"
            }`}
          >
            {current.state === "current" ? <Clock className="h-4 w-4" /> : <current.icon className="h-4 w-4" />}
          </span>
          <div>
            <p className="text-xs font-medium text-muted-foreground">Current status</p>
            <p className="text-base font-semibold text-foreground">{current.title}</p>
            <p className="mt-0.5 text-sm text-muted-foreground">{current.description}</p>
          </div>
        </div>
        {showPayAction && <ResumeOrderButton orderId={orderId} />}
        {showDeliveryActions && <ConfirmDeliveredButton orderId={orderId} />}
      </div>

      {showDeliveryActions && (
        <div className="-mt-2 mb-6 flex flex-col gap-2 rounded-md bg-muted/60 px-4 py-3 text-xs text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>
            Got your parcel? Let us know. If we don&apos;t hear from you, the order is marked as
            delivered automatically {AUTO_DELIVER_AFTER_DAYS} days after it ships.
          </p>
          <Link
            href="/returns-policy"
            className="shrink-0 font-medium text-foreground underline underline-offset-2 hover:text-primary"
          >
            There&apos;s a problem with my order
          </Link>
        </div>
      )}

      {/* Steps: vertical on mobile, horizontal from md */}
      <ol className="relative flex flex-col gap-0 md:flex-row">
        {steps.map((step, i) => {
          const last = i === steps.length - 1
          const next = steps[i + 1]
          const lineDone = step.state === "done" && next && next.state !== "upcoming"
          const Icon = step.icon
          return (
            <li key={step.key} className="relative flex gap-4 pb-6 last:pb-0 md:flex-1 md:flex-col md:items-center md:gap-3 md:pb-0 md:text-center">
              {/* Connector */}
              {!last && (
                <span
                  aria-hidden
                  className={`absolute left-[17px] top-9 h-[calc(100%-2.25rem)] w-0.5 md:left-[calc(50%+1.25rem)] md:top-[17px] md:h-0.5 md:w-[calc(100%-2.5rem)] ${
                    lineDone ? "bg-primary" : "bg-border"
                  }`}
                />
              )}

              {/* Node */}
              <span
                className={`relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 ${
                  step.state === "done"
                    ? "border-primary bg-primary text-primary-foreground"
                    : step.state === "current"
                      ? "border-primary bg-background text-primary"
                      : step.state === "error"
                        ? "border-red-500 bg-red-500/15 text-red-400"
                        : "border-border bg-background text-muted-foreground"
                }`}
              >
                {step.state === "done" ? <Check className="h-4 w-4" strokeWidth={3} /> : <Icon className="h-4 w-4" />}
                {step.state === "current" && (
                  <span className="absolute inset-0 animate-ping rounded-full border-2 border-primary opacity-30" />
                )}
              </span>

              {/* Text */}
              <div className="min-w-0 pt-1 md:px-2 md:pt-0">
                <p
                  className={`text-sm font-semibold ${
                    step.state === "upcoming"
                      ? "text-muted-foreground"
                      : step.state === "error"
                        ? "text-red-400"
                        : "text-foreground"
                  }`}
                >
                  {step.title}
                </p>
                {step.date && (
                  <p className="mt-0.5 text-xs text-muted-foreground">{formatDate(step.date)}</p>
                )}
                <p className="mt-1 text-xs text-muted-foreground md:hidden">{step.description}</p>
              </div>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
