"use client"

import { useMemo, useState } from "react"
import { useRouter } from "next/navigation"
import { Minus, Plus, Landmark, CreditCard } from "lucide-react"
import { requestRefund } from "@/engine/api/refunds"
import { RefundPhotoPicker, type PickedPhoto } from "@/engine/components/refunds/RefundPhotoPicker"
import { PHOTO_REQUIRED_REASONS, PHOTO_TIPS } from "@/lib/refund-photos"

export type RefundableItem = {
  id: string
  name: string
  variant: string
  imageUrl: string | null
  maxQuantity: number
  unitRefund: number
}

const REASONS: { value: string; label: string }[] = [
  { value: "DEFECTIVE", label: "Item is faulty or not working" },
  { value: "DAMAGED_IN_DELIVERY", label: "Damaged in delivery" },
  { value: "WRONG_ITEM", label: "Received the wrong item" },
  { value: "NOT_AS_DESCRIBED", label: "Not as described" },
  { value: "CHANGED_MIND", label: "Changed my mind" },
  { value: "OTHER", label: "Other" },
]

const input =
  "w-full rounded-lg border border-border bg-card px-3 py-2.5 text-sm text-foreground outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/25"

export function RefundRequestForm({
  orderId,
  items,
  isCod,
  maxTotal,
}: {
  orderId: string
  items: RefundableItem[]
  isCod: boolean
  maxTotal: number
}) {
  const router = useRouter()
  const [qty, setQty] = useState<Record<string, number>>(() =>
    Object.fromEntries(items.map((i) => [i.id, items.length === 1 ? i.maxQuantity : 0]))
  )
  const [reason, setReason] = useState("")
  const [photos, setPhotos] = useState<PickedPhoto[]>([])
  const photosRequired = PHOTO_REQUIRED_REASONS.includes(reason)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const money = (n: number) =>
    new Intl.NumberFormat("en-LK", { style: "currency", currency: "LKR", minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(n)

  const total = useMemo(
    () => Math.min(items.reduce((s, i) => s + (qty[i.id] ?? 0) * i.unitRefund, 0), maxTotal),
    [items, qty, maxTotal]
  )

  async function handleSubmit(formData: FormData) {
    setSubmitting(true)
    setError(null)
    for (const i of items) formData.set(`qty_${i.id}`, String(qty[i.id] ?? 0))
    formData.set("orderId", orderId)
    formData.delete("photos")
    photos.forEach((p, i) => formData.append("photos", p.file, `photo-${i + 1}.jpg`))
    try {
      const result = await requestRefund(formData)
      if (!result.ok) {
        setError(result.error)
        setSubmitting(false)
        return
      }
      router.push(`/account/orders/${orderId}`)
      router.refresh()
    } catch {
      setError("Something went wrong. Please refresh the page and try again.")
      setSubmitting(false)
    }
  }

  return (
    <form action={handleSubmit} className="space-y-8">
      {/* 1. Items */}
      <section>
        <h2 className="mb-3 text-sm font-semibold text-foreground">1. Which items?</h2>
        <ul className="divide-y divide-border rounded-lg border border-border bg-card">
          {items.map((item) => {
            const q = qty[item.id] ?? 0
            return (
              <li key={item.id} className="flex items-center gap-4 p-4">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-foreground">{item.name}</p>
                  <p className="text-xs text-muted-foreground">{item.variant}</p>
                  <p className="mt-1 font-mono text-xs text-muted-foreground">
                    {money(item.unitRefund)} each · up to {item.maxQuantity}
                  </p>
                </div>
                <div className="flex items-center rounded-lg border border-border">
                  <button
                    type="button"
                    aria-label="Decrease"
                    onClick={() => setQty((s) => ({ ...s, [item.id]: Math.max(0, q - 1) }))}
                    disabled={q === 0}
                    className="flex h-9 w-9 items-center justify-center text-foreground hover:bg-muted disabled:opacity-40"
                  >
                    <Minus className="h-3.5 w-3.5" />
                  </button>
                  <span className="w-8 text-center text-sm text-foreground">{q}</span>
                  <button
                    type="button"
                    aria-label="Increase"
                    onClick={() => setQty((s) => ({ ...s, [item.id]: Math.min(item.maxQuantity, q + 1) }))}
                    disabled={q >= item.maxQuantity}
                    className="flex h-9 w-9 items-center justify-center text-foreground hover:bg-muted disabled:opacity-40"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </li>
            )
          })}
        </ul>
      </section>

      {/* 2. Reason */}
      <section>
        <h2 className="mb-3 text-sm font-semibold text-foreground">2. What&apos;s the problem?</h2>
        <div className="grid gap-2 sm:grid-cols-2">
          {REASONS.map((r) => (
            <label
              key={r.value}
              className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3 text-sm transition-colors ${
                reason === r.value ? "border-primary bg-primary/5 text-foreground" : "border-border text-muted-foreground hover:border-muted-foreground"
              }`}
            >
              <input
                type="radio"
                name="reason"
                value={r.value}
                checked={reason === r.value}
                onChange={() => setReason(r.value)}
                className="accent-primary"
              />
              {r.label}
            </label>
          ))}
        </div>
        <textarea
          name="details"
          rows={4}
          maxLength={2000}
          placeholder={
            reason === "DEFECTIVE"
              ? "What isn't working? e.g. no display, won't power on, fan noise…"
              : "Tell us a little more (optional, but it helps us sort it out faster)"
          }
          className={`${input} mt-3`}
        />
        <RefundPhotoPicker
          photos={photos}
          onChange={setPhotos}
          required={photosRequired}
          tip={
            PHOTO_TIPS[reason] ??
            "Photos help us sort out your request faster. They're required if an item is faulty, damaged or not what you ordered."
          }
        />
      </section>

      {/* 3. How you'll be refunded */}
      <section>
        <h2 className="mb-3 text-sm font-semibold text-foreground">3. How you&apos;ll get your money</h2>
        {isCod ? (
          <div className="rounded-lg border border-border bg-card p-4">
            <p className="mb-4 flex items-start gap-2 text-sm text-muted-foreground">
              <Landmark className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
              You paid cash on delivery, so we&apos;ll refund you by bank transfer. These details are
              only used for this refund and deleted once it&apos;s done.
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              <input name="bankName" required placeholder="Bank (e.g. Sampath Bank)" className={input} />
              <input name="bankBranch" placeholder="Branch (optional)" className={input} />
              <input name="bankAccountName" required placeholder="Account holder name" className={input} />
              <input
                name="bankAccountNumber"
                required
                inputMode="numeric"
                placeholder="Account number"
                className={input}
              />
            </div>
          </div>
        ) : (
          <p className="flex items-start gap-2 rounded-lg border border-border bg-card p-4 text-sm text-muted-foreground">
            <CreditCard className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            Back to the card you paid with. Once sent, it usually shows on your statement within 7 to 14
            business days.
          </p>
        )}
      </section>

      {/* Summary + submit */}
      <div className="flex flex-col gap-4 rounded-lg border border-border bg-card p-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs text-muted-foreground">Refund amount (shipping not included)</p>
          <p className="font-mono text-xl font-semibold text-foreground">{money(total)}</p>
          <p className="mt-1 text-xs text-muted-foreground">
            {photosRequired && photos.length === 0
              ? "Add at least one photo to submit."
              : "Final amount is confirmed after we review your request."}
          </p>
        </div>
        <button
          type="submit"
          disabled={submitting || total <= 0 || !reason || (photosRequired && photos.length === 0)}
          className="rounded-lg bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-50"
        >
          {submitting ? (photos.length ? "Uploading photos…" : "Sending…") : "Submit request"}
        </button>
      </div>

      {error && (
        <p className="rounded-md bg-red-500/10 px-3 py-2 text-sm text-red-400">{error}</p>
      )}
    </form>
  )
}
