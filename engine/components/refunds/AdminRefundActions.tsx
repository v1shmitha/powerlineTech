"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { adminApproveRefund, adminCompleteRefund, adminRejectRefund } from "@/engine/api/refunds"

const input =
  "w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-primary"
const label = "text-xs font-semibold uppercase text-muted-foreground"

export function AdminRefundActions({
  refundId,
  status,
  method,
  requestedAmount,
  approvedAmount,
  maxRefundable,
  defaultRestock,
}: {
  refundId: string
  status: "REQUESTED" | "APPROVED" | "REJECTED" | "REFUNDED" | "CANCELLED"
  method: "PAYHERE" | "BANK_TRANSFER"
  requestedAmount: number
  approvedAmount: number | null
  maxRefundable: number
  defaultRestock: boolean
}) {
  const router = useRouter()
  const [busy, setBusy] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [showReject, setShowReject] = useState(false)

  async function run(
    key: string,
    action: (id: string, fd: FormData) => Promise<{ ok: true } | { ok: false; error: string }>,
    formData: FormData,
    confirmText?: string
  ) {
    if (confirmText && !confirm(confirmText)) return
    setBusy(key)
    setError(null)
    try {
      const result = await action(refundId, formData)
      if (!result.ok) setError(result.error)
      else {
        setShowReject(false)
        router.refresh()
      }
    } catch {
      setError("Something went wrong. Please refresh and try again.")
    }
    setBusy(null)
  }

  if (status !== "REQUESTED" && status !== "APPROVED") return null

  return (
    <div className="space-y-5">
      {status === "REQUESTED" && (
        <form
          action={(fd) => run("approve", adminApproveRefund, fd)}
          className="space-y-3 rounded-lg border border-border bg-card p-4"
        >
          <p className="text-sm font-semibold text-foreground">Approve</p>
          <div className="space-y-1.5">
            <label className={label} htmlFor="amount">Refund amount (LKR)</label>
            <input
              id="amount"
              name="amount"
              inputMode="decimal"
              defaultValue={Math.min(requestedAmount, maxRefundable).toFixed(2)}
              className={input}
            />
            <p className="text-xs text-muted-foreground">
              Requested {requestedAmount.toLocaleString("en-LK")} · at most {maxRefundable.toLocaleString("en-LK")} left on this order.
              Add shipping here if the return is your mistake.
            </p>
          </div>
          <div className="space-y-1.5">
            <label className={label} htmlFor="approve-note">Message to customer (optional)</label>
            <textarea
              id="approve-note"
              name="note"
              rows={2}
              placeholder="e.g. Our courier will collect the laptop on Monday."
              className={input}
            />
          </div>
          <button
            type="submit"
            disabled={!!busy}
            className="w-full rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
          >
            {busy === "approve" ? "Approving…" : "Approve refund"}
          </button>
        </form>
      )}

      {status === "APPROVED" && (
        <form
          action={(fd) =>
            run(
              "complete",
              adminCompleteRefund,
              fd,
              "Only continue if you've already sent the money. Mark this refund as sent?"
            )
          }
          className="space-y-3 rounded-lg border border-primary/40 bg-card p-4"
        >
          <p className="text-sm font-semibold text-foreground">Send the money, then record it</p>
          <ol className="list-decimal space-y-1 pl-5 text-xs text-muted-foreground">
            {method === "PAYHERE" ? (
              <>
                <li>Open the PayHere merchant portal → Payments, and find the payment ID shown on this page.</li>
                <li>Refund <strong className="text-foreground">LKR {approvedAmount?.toLocaleString("en-LK")}</strong> (use a partial refund if it&apos;s less than the payment).</li>
                <li>Copy PayHere&apos;s refund number into the box below.</li>
              </>
            ) : (
              <>
                <li>Transfer <strong className="text-foreground">LKR {approvedAmount?.toLocaleString("en-LK")}</strong> to the customer&apos;s bank account shown on this page.</li>
                <li>Enter the transfer reference below. The bank details are deleted once you save.</li>
              </>
            )}
          </ol>
          <div className="space-y-1.5">
            <label className={label} htmlFor="reference">
              {method === "PAYHERE" ? "PayHere refund number" : "Bank transfer reference"}
            </label>
            <input id="reference" name="reference" required className={input} />
          </div>
          <label className="flex items-start gap-2 text-sm text-foreground">
            <input type="checkbox" name="restock" defaultChecked={defaultRestock} className="mt-0.5 accent-primary" />
            <span>
              Put the items back in stock
              <span className="block text-xs text-muted-foreground">
                Untick for faulty or damaged items you can&apos;t sell again.
              </span>
            </span>
          </label>
          <div className="space-y-1.5">
            <label className={label} htmlFor="complete-note">Message to customer (optional)</label>
            <textarea id="complete-note" name="note" rows={2} className={input} />
          </div>
          <button
            type="submit"
            disabled={!!busy}
            className="w-full rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
          >
            {busy === "complete" ? "Saving…" : "Mark as refunded"}
          </button>
        </form>
      )}

      {/* Reject */}
      {showReject ? (
        <form
          action={(fd) => run("reject", adminRejectRefund, fd, "Reject this refund?")}
          className="space-y-3 rounded-lg border border-red-500/30 bg-card p-4"
        >
          <p className="text-sm font-semibold text-red-400">Reject</p>
          <div className="space-y-1.5">
            <label className={label} htmlFor="reject-note">Reason (sent to the customer)</label>
            <textarea id="reject-note" name="note" rows={3} required className={input} />
          </div>
          <div className="flex gap-2">
            <button
              type="submit"
              disabled={!!busy}
              className="flex-1 rounded-md bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-600/90 disabled:opacity-50"
            >
              {busy === "reject" ? "Rejecting…" : "Reject refund"}
            </button>
            <button
              type="button"
              onClick={() => setShowReject(false)}
              className="rounded-md border border-border px-4 py-2 text-sm font-semibold hover:bg-muted"
            >
              Back
            </button>
          </div>
        </form>
      ) : (
        <button
          type="button"
          onClick={() => setShowReject(true)}
          className="text-sm text-red-400 hover:underline"
        >
          Reject this refund…
        </button>
      )}

      {error && <p className="rounded-md bg-red-500/10 px-3 py-2 text-sm text-red-400">{error}</p>}
    </div>
  )
}
