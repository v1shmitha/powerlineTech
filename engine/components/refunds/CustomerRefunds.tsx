import Link from "next/link"
import { RotateCcw, Check, Clock, XCircle, Banknote, CreditCard } from "lucide-react"
import type { Prisma } from "@prisma/client"
import { CancelRefundButton } from "@/engine/components/refunds/CancelRefundButton"
import {
  REFUND_REASON_LABELS,
  REFUND_STATUS_LABELS,
  REFUND_WINDOW_DAYS,
  customerRefundEligibility,
  refundWindowEndsAt,
  type OrderForRefund,
} from "@/lib/refunds"

type RefundWithItems = Prisma.RefundGetPayload<{ include: { items: true } }>

function money(n: unknown) {
  return new Intl.NumberFormat("en-LK", {
    style: "currency",
    currency: "LKR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(Number(n))
}

function date(d: Date) {
  return new Date(d).toLocaleDateString("en-LK", { day: "numeric", month: "short", year: "numeric" })
}

/** Refund requests on an order, plus the "Request a refund" entry point. */
export function CustomerRefunds({
  orderId,
  order,
  refunds,
  itemNames,
}: {
  orderId: string
  order: OrderForRefund
  refunds: RefundWithItems[]
  itemNames: Record<string, string>
}) {
  const eligibility = customerRefundEligibility(order)
  const showWindowNote = order.status === "DELIVERED"

  if (refunds.length === 0 && !eligibility.ok && !showWindowNote) return null

  return (
    <section className="mt-6 rounded-md border border-border bg-card p-5">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="flex items-center gap-2 text-sm font-semibold text-foreground">
            <RotateCcw className="h-4 w-4 text-primary" />
            Returns &amp; refunds
          </p>
          {showWindowNote && (
            <p className="mt-1 text-xs text-muted-foreground">
              {eligibility.ok
                ? `You can request a refund until ${date(refundWindowEndsAt(order))} (${REFUND_WINDOW_DAYS} days after delivery).`
                : eligibility.reason}
            </p>
          )}
        </div>
        {eligibility.ok && (
          <Link
            href={`/account/orders/${orderId}/refund`}
            className="rounded-md border border-border px-3 py-1.5 text-sm font-semibold text-foreground transition-colors hover:border-primary hover:text-primary"
          >
            Request a refund
          </Link>
        )}
      </div>

      {refunds.length > 0 && (
        <ul className="space-y-3">
          {refunds.map((r) => {
            const steps = ["REQUESTED", "APPROVED", "REFUNDED"] as const
            const reached =
              r.status === "REFUNDED" ? 2 : r.status === "APPROVED" ? 1 : 0
            const ended = r.status === "REJECTED" || r.status === "CANCELLED"
            const amount = r.approvedAmount ?? r.requestedAmount
            return (
              <li key={r.id} className="rounded-md border border-border bg-background/40 p-4">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <p className="font-mono text-sm text-foreground">{r.refundNumber}</p>
                    <p className="text-xs text-muted-foreground">
                      {date(r.createdAt)} · {REFUND_REASON_LABELS[r.reason]}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-mono text-sm font-semibold text-foreground">{money(amount)}</p>
                    <span
                      className={`mt-1 inline-block rounded px-2 py-0.5 text-xs font-medium ${
                        r.status === "REFUNDED"
                          ? "bg-green-500/10 text-green-400"
                          : ended
                            ? "bg-red-500/10 text-red-400"
                            : "bg-yellow-500/10 text-yellow-400"
                      }`}
                    >
                      {REFUND_STATUS_LABELS[r.status]}
                    </span>
                  </div>
                </div>

                <p className="mt-2 text-xs text-muted-foreground">
                  {r.items.map((i) => `${itemNames[i.orderItemId] ?? "Item"} × ${i.quantity}`).join(", ")}
                  {r.photoPaths.length > 0 &&
                    ` · ${r.photoPaths.length} photo${r.photoPaths.length === 1 ? "" : "s"} attached`}
                </p>

                {/* Mini progress */}
                {!ended && (
                  <ol className="mt-3 flex items-center gap-2 text-xs">
                    {steps.map((s, idx) => (
                      <li key={s} className="flex items-center gap-2">
                        <span
                          className={`flex h-5 w-5 items-center justify-center rounded-full ${
                            idx <= reached ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                          }`}
                        >
                          {idx < reached || r.status === "REFUNDED" ? <Check className="h-3 w-3" strokeWidth={3} /> : idx === reached ? <Clock className="h-3 w-3" /> : null}
                        </span>
                        <span className={idx <= reached ? "text-foreground" : "text-muted-foreground"}>
                          {s === "REQUESTED" ? "Requested" : s === "APPROVED" ? "Approved" : "Money sent"}
                        </span>
                        {idx < steps.length - 1 && <span className="h-px w-6 bg-border" />}
                      </li>
                    ))}
                  </ol>
                )}

                <div className="mt-3 space-y-1 text-xs text-muted-foreground">
                  {r.status === "REQUESTED" && <p>We&apos;re reviewing your request. We usually reply within 2 business days.</p>}
                  {r.status === "APPROVED" && (
                    <p>Approved. If we need the item back, we&apos;ll contact you to arrange it, then send your money.</p>
                  )}
                  {r.status === "REFUNDED" && r.refundedAt && (
                    <p className="flex items-center gap-1.5">
                      {r.method === "PAYHERE" ? <CreditCard className="h-3.5 w-3.5" /> : <Banknote className="h-3.5 w-3.5" />}
                      Sent on {date(r.refundedAt)}{" "}
                      {r.method === "PAYHERE"
                        ? "to your card. It can take 7 to 14 business days to show on your statement."
                        : "by bank transfer. It usually arrives within 1 to 3 business days."}
                      {r.reference ? ` Reference: ${r.reference}` : ""}
                    </p>
                  )}
                  {r.status === "REJECTED" && (
                    <p className="flex items-center gap-1.5 text-red-400">
                      <XCircle className="h-3.5 w-3.5" /> This request wasn&apos;t approved.
                    </p>
                  )}
                  {r.adminNote && (r.status !== "REQUESTED") && (
                    <p>
                      <span className="text-foreground">Note from us:</span> {r.adminNote}
                    </p>
                  )}
                </div>

                {r.status === "REQUESTED" && (
                  <div className="mt-2 flex justify-end">
                    <CancelRefundButton refundId={r.id} />
                  </div>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
