"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { adminCreateRefund } from "@/engine/api/refunds"

const input =
  "w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground outline-none focus:border-primary"

export function AdminCreateRefundForm({
  orderId,
  items,
  maxRefundable,
}: {
  orderId: string
  items: { id: string; name: string; maxQuantity: number; unitRefund: number }[]
  maxRefundable: number
}) {
  const router = useRouter()
  const [open, setOpen] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="w-full rounded-md border border-border px-4 py-2 text-sm font-semibold hover:bg-muted"
      >
        Issue a refund…
      </button>
    )
  }

  async function handle(fd: FormData) {
    setBusy(true)
    setError(null)
    try {
      const result = await adminCreateRefund(orderId, fd)
      if (!result.ok) {
        setError(result.error)
        setBusy(false)
        return
      }
      router.push(`/admin/refunds/${result.refundId}`)
    } catch {
      setError("Something went wrong. Please refresh and try again.")
      setBusy(false)
    }
  }

  return (
    <form action={handle} className="space-y-3 rounded-lg border border-border bg-card p-4">
      <p className="text-sm font-semibold text-foreground">Issue a refund</p>
      <div className="space-y-2">
        {items.map((i) => (
          <label key={i.id} className="flex items-center justify-between gap-3 text-sm">
            <span className="min-w-0 flex-1 truncate text-foreground">
              {i.name}
              <span className="block text-xs text-muted-foreground">
                LKR {i.unitRefund.toLocaleString("en-LK")} each · up to {i.maxQuantity}
              </span>
            </span>
            <input
              type="number"
              name={`qty_${i.id}`}
              min={0}
              max={i.maxQuantity}
              defaultValue={0}
              className={`${input} w-20`}
            />
          </label>
        ))}
      </div>
      <select name="reason" defaultValue="OTHER" className={input}>
        <option value="DEFECTIVE">Faulty / not working</option>
        <option value="DAMAGED_IN_DELIVERY">Damaged in delivery</option>
        <option value="WRONG_ITEM">Wrong item sent</option>
        <option value="NOT_AS_DESCRIBED">Not as described</option>
        <option value="CHANGED_MIND">Customer changed mind</option>
        <option value="OTHER">Other (e.g. order cancelled after payment)</option>
      </select>
      <input
        name="amount"
        inputMode="decimal"
        placeholder={`Custom amount (blank = item total, max ${maxRefundable.toLocaleString("en-LK")})`}
        className={input}
      />
      <textarea name="note" rows={2} placeholder="Message to customer (optional)" className={input} />
      <div className="flex gap-2">
        <button
          type="submit"
          disabled={busy}
          className="flex-1 rounded-md bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-50"
        >
          {busy ? "Creating…" : "Create approved refund"}
        </button>
        <button type="button" onClick={() => setOpen(false)} className="rounded-md border border-border px-4 py-2 text-sm font-semibold hover:bg-muted">
          Cancel
        </button>
      </div>
      {error && <p className="text-sm text-red-400">{error}</p>}
    </form>
  )
}
