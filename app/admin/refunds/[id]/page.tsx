import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeft, CreditCard, Landmark, User } from "lucide-react"
import { prisma } from "@/engine/lib/prisma"
import { formatVariantSummary } from "@/lib/variants"
import { REFUND_REASON_LABELS, REFUND_STATUS_LABELS, maxRefundable } from "@/lib/refunds"
import { AdminRefundActions } from "@/engine/components/refunds/AdminRefundActions"
import { createAdminClient, REFUND_EVIDENCE_BUCKET } from "@/engine/lib/supabase/admin"
import { REFUND_PHOTO_RETENTION_DAYS } from "@/lib/refund-photos"

// Signed links are generated per request; never cache this page.
export const dynamic = "force-dynamic"

function money(n: unknown) {
  return new Intl.NumberFormat("en-LK", { style: "currency", currency: "LKR", minimumFractionDigits: 0, maximumFractionDigits: 2 }).format(Number(n))
}
function when(d: Date | null) {
  return d ? new Intl.DateTimeFormat("en-LK", { dateStyle: "medium", timeStyle: "short" }).format(d) : null
}

export default async function AdminRefundDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const refund = await prisma.refund.findUnique({
    where: { id },
    include: {
      customer: true,
      items: { include: { orderItem: { include: { variant: { include: { product: true } } } } } },
      order: {
        include: {
          payment: true,
          items: true,
          refunds: { include: { items: true } },
        },
      },
    },
  })
  if (!refund) notFound()

  const { order } = refund

  // Private bucket → short-lived signed links (1 hour), admin-only page.
  let photoUrls: string[] = []
  if (refund.photoPaths.length > 0) {
    const { data, error } = await createAdminClient()
      .storage.from(REFUND_EVIDENCE_BUCKET)
      .createSignedUrls(refund.photoPaths, 60 * 60)
    if (error) console.error("Could not sign refund photo URLs:", error)
    photoUrls = (data ?? []).map((d) => d.signedUrl).filter((u): u is string => !!u)
  }
  const left = maxRefundable(order)
  const history = [
    { label: "Requested", at: refund.createdAt },
    { label: "Approved", at: refund.approvedAt },
    { label: refund.status === "REJECTED" ? "Rejected" : refund.status === "CANCELLED" ? "Cancelled by customer" : "Refunded", at: refund.refundedAt ?? (refund.status === "REJECTED" || refund.status === "CANCELLED" ? refund.updatedAt : null) },
  ]

  return (
    <div className="space-y-6">
      <Link href="/admin/refunds" className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground">
        <ArrowLeft className="h-4 w-4" /> Refunds
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="font-mono text-xl font-semibold text-foreground">{refund.refundNumber}</h1>
          <p className="text-sm text-muted-foreground">
            Order{" "}
            <Link href={`/admin/orders/${order.id}`} className="text-foreground underline underline-offset-2">
              {order.orderNumber}
            </Link>{" "}
            · {money(order.total)} paid · {REFUND_REASON_LABELS[refund.reason]}
          </p>
        </div>
        <span className="rounded-md bg-muted px-3 py-1 text-sm font-semibold text-foreground">
          {REFUND_STATUS_LABELS[refund.status]}
        </span>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_22rem]">
        <div className="space-y-6">
          {/* Items */}
          <div className="rounded-lg border border-border bg-card">
            <p className="border-b border-border px-5 py-3 text-xs font-semibold uppercase text-muted-foreground">Items to refund</p>
            <ul className="divide-y divide-border">
              {refund.items.map((i) => (
                <li key={i.id} className="flex items-center justify-between gap-4 px-5 py-3 text-sm">
                  <div>
                    <p className="font-medium text-foreground">{i.orderItem.variant.product.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {formatVariantSummary(i.orderItem.variant.attributes as Record<string, string>)} · SKU {i.orderItem.variant.sku} · qty {i.quantity} of {i.orderItem.quantity}
                    </p>
                  </div>
                  <p className="font-mono text-foreground">{money(i.amount)}</p>
                </li>
              ))}
            </ul>
            <div className="space-y-1 border-t border-border px-5 py-3 text-sm">
              <div className="flex justify-between text-muted-foreground">
                <span>Requested (items, after coupon, no shipping)</span>
                <span className="font-mono">{money(refund.requestedAmount)}</span>
              </div>
              {refund.approvedAmount && (
                <div className="flex justify-between font-semibold text-foreground">
                  <span>Approved</span>
                  <span className="font-mono">{money(refund.approvedAmount)}</span>
                </div>
              )}
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>Still refundable on this order</span>
                <span className="font-mono">{money(left)}</span>
              </div>
            </div>
          </div>

          {/* Customer's explanation */}
          <div className="rounded-lg border border-border bg-card p-5 text-sm">
            <p className="mb-2 text-xs font-semibold uppercase text-muted-foreground">Customer&apos;s explanation</p>
            <p className="whitespace-pre-wrap text-foreground">{refund.details || "No details given."}</p>
            {refund.adminNote && (
              <>
                <p className="mb-1 mt-4 text-xs font-semibold uppercase text-muted-foreground">Our note to the customer</p>
                <p className="whitespace-pre-wrap text-foreground">{refund.adminNote}</p>
              </>
            )}
          </div>

          {/* Evidence photos */}
          <div className="rounded-lg border border-border bg-card p-5 text-sm">
            <p className="mb-3 text-xs font-semibold uppercase text-muted-foreground">
              Photos ({refund.photoPaths.length})
            </p>
            {photoUrls.length > 0 ? (
              <>
                <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
                  {photoUrls.map((url, i) => (
                    <a
                      key={url}
                      href={url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block aspect-square overflow-hidden rounded-md border border-border bg-muted hover:border-primary"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element -- private signed URL */}
                      <img src={url} alt={`Evidence photo ${i + 1}`} className="h-full w-full object-cover" />
                    </a>
                  ))}
                </div>
                <p className="mt-2 text-xs text-muted-foreground">
                  Click a photo to open it full size. Links expire after an hour; reload the page for fresh ones.
                  Photos are deleted {REFUND_PHOTO_RETENTION_DAYS} days after this refund closes.
                </p>
              </>
            ) : refund.photosPurgedAt ? (
              <p className="text-muted-foreground">
                Photos were deleted on {when(refund.photosPurgedAt)} ({REFUND_PHOTO_RETENTION_DAYS}-day retention).
              </p>
            ) : refund.photoPaths.length > 0 ? (
              <p className="text-red-400">Photos couldn&apos;t be loaded. Check the storage bucket setup.</p>
            ) : (
              <p className="text-muted-foreground">No photos attached.</p>
            )}
          </div>

          {/* History */}
          <div className="rounded-lg border border-border bg-card p-5 text-sm">
            <p className="mb-3 text-xs font-semibold uppercase text-muted-foreground">History</p>
            <ul className="space-y-2">
              {history.filter((h) => h.at).map((h) => (
                <li key={h.label} className="flex justify-between">
                  <span className="text-foreground">{h.label}</span>
                  <span className="text-muted-foreground">{when(h.at)}</span>
                </li>
              ))}
              {refund.reference && (
                <li className="flex justify-between">
                  <span className="text-foreground">Reference</span>
                  <span className="font-mono text-muted-foreground">{refund.reference}</span>
                </li>
              )}
              {refund.status === "REFUNDED" && (
                <li className="flex justify-between">
                  <span className="text-foreground">Restocked</span>
                  <span className="text-muted-foreground">{refund.restocked ? "Yes" : "No"}</span>
                </li>
              )}
            </ul>
          </div>
        </div>

        <div className="space-y-6">
          {/* Customer */}
          <div className="rounded-lg border border-border bg-card p-5 text-sm">
            <p className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase text-muted-foreground">
              <User className="h-3.5 w-3.5" /> Customer
            </p>
            <p className="font-medium text-foreground">{refund.customer.firstName} {refund.customer.lastName}</p>
            <p className="text-muted-foreground">{refund.customer.email}</p>
            {refund.customer.phone && <p className="text-muted-foreground">{refund.customer.phone}</p>}
          </div>

          {/* Where the money goes */}
          <div className="rounded-lg border border-border bg-card p-5 text-sm">
            {refund.method === "PAYHERE" ? (
              <>
                <p className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase text-muted-foreground">
                  <CreditCard className="h-3.5 w-3.5" /> Refund to card (PayHere)
                </p>
                <p className="text-muted-foreground">PayHere payment ID</p>
                <p className="font-mono text-foreground">{order.payment?.payherePaymentId ?? "Not recorded"}</p>
                <p className="mt-2 text-muted-foreground">PayHere order ID</p>
                <p className="break-all font-mono text-foreground">{order.payment?.payhereOrderId ?? "Not recorded"}</p>
              </>
            ) : (
              <>
                <p className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase text-muted-foreground">
                  <Landmark className="h-3.5 w-3.5" /> Refund by bank transfer
                </p>
                {refund.bankAccountNumber ? (
                  <dl className="space-y-1">
                    <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Bank</dt><dd className="text-right text-foreground">{refund.bankName}</dd></div>
                    {refund.bankBranch && <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Branch</dt><dd className="text-right text-foreground">{refund.bankBranch}</dd></div>}
                    <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Account name</dt><dd className="text-right text-foreground">{refund.bankAccountName}</dd></div>
                    <div className="flex justify-between gap-3"><dt className="text-muted-foreground">Account no.</dt><dd className="text-right font-mono text-foreground">{refund.bankAccountNumber}</dd></div>
                  </dl>
                ) : (
                  <p className="text-muted-foreground">
                    {refund.status === "REFUNDED" || refund.status === "REJECTED" || refund.status === "CANCELLED"
                      ? "Bank details were deleted after this refund closed."
                      : "No bank details given. Contact the customer to get them."}
                  </p>
                )}
              </>
            )}
          </div>

          <AdminRefundActions
            refundId={refund.id}
            status={refund.status}
            method={refund.method}
            requestedAmount={Number(refund.requestedAmount)}
            approvedAmount={refund.approvedAmount ? Number(refund.approvedAmount) : null}
            maxRefundable={Number(left)}
            defaultRestock={refund.reason === "CHANGED_MIND" || refund.reason === "WRONG_ITEM" || refund.reason === "OTHER"}
          />
        </div>
      </div>
    </div>
  )
}
