import Link from "next/link"
import type { RefundStatus } from "@prisma/client"
import { prisma } from "@/engine/lib/prisma"
import { REFUND_REASON_LABELS, REFUND_STATUS_LABELS } from "@/lib/refunds"

const TABS: { label: string; status?: RefundStatus }[] = [
  { label: "Needs review", status: "REQUESTED" },
  { label: "Approved, to pay", status: "APPROVED" },
  { label: "Refunded", status: "REFUNDED" },
  { label: "Rejected", status: "REJECTED" },
  { label: "All" },
]

function money(n: unknown) {
  return new Intl.NumberFormat("en-LK", { style: "currency", currency: "LKR", minimumFractionDigits: 0 }).format(Number(n))
}

export default async function AdminRefundsPage({
  searchParams,
}: {
  searchParams: Promise<{ status?: string }>
}) {
  const { status: raw } = await searchParams
  const active = TABS.find((t) => t.status === raw) ?? (raw === "all" ? TABS[4] : TABS[0])

  const [refunds, counts] = await Promise.all([
    prisma.refund.findMany({
      where: active.status ? { status: active.status } : {},
      include: { order: { select: { orderNumber: true } }, customer: true },
      orderBy: { createdAt: "desc" },
      take: 200,
    }),
    prisma.refund.groupBy({ by: ["status"], _count: true }),
  ])
  const countFor = (s?: RefundStatus) =>
    s ? counts.find((c) => c.status === s)?._count ?? 0 : counts.reduce((a, c) => a + c._count, 0)

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold text-foreground">Refunds</h1>
        <p className="text-sm text-muted-foreground">
          Card refunds are sent from the PayHere portal; COD refunds by bank transfer.
        </p>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-border pb-1">
        {TABS.map((t) => {
          const isActive = t === active
          return (
            <Link
              key={t.label}
              href={`/admin/refunds?status=${t.status ?? "all"}`}
              className={`-mb-[9px] flex items-center gap-1.5 border-b-2 px-3 py-2 text-sm font-medium ${
                isActive ? "border-primary text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"
              }`}
            >
              {t.label}
              <span className={`rounded-full px-1.5 py-0.5 text-xs font-semibold ${isActive ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
                {countFor(t.status)}
              </span>
            </Link>
          )
        })}
      </div>

      <div className="overflow-hidden rounded-lg border border-border bg-card">
        {refunds.length === 0 ? (
          <p className="py-12 text-center text-sm text-muted-foreground">Nothing here.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-border bg-muted text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="px-5 py-3 font-semibold">Refund</th>
                  <th className="px-5 py-3 font-semibold">Order</th>
                  <th className="px-5 py-3 font-semibold">Customer</th>
                  <th className="px-5 py-3 font-semibold">Reason</th>
                  <th className="px-5 py-3 font-semibold">Amount</th>
                  <th className="px-5 py-3 font-semibold">Pay back by</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {refunds.map((r) => (
                  <tr key={r.id} className="transition-colors hover:bg-muted">
                    <td className="whitespace-nowrap px-5 py-3">
                      <Link href={`/admin/refunds/${r.id}`} className="font-mono font-medium text-foreground hover:text-primary">
                        {r.refundNumber}
                      </Link>
                      <div className="text-xs text-muted-foreground">{r.createdAt.toLocaleDateString("en-LK")}</div>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3">
                      <Link href={`/admin/orders/${r.orderId}`} className="text-muted-foreground hover:text-foreground">
                        {r.order.orderNumber}
                      </Link>
                    </td>
                    <td className="px-5 py-3 text-foreground">
                      {r.customer.firstName} {r.customer.lastName}
                    </td>
                    <td className="px-5 py-3 text-muted-foreground">{REFUND_REASON_LABELS[r.reason]}</td>
                    <td className="whitespace-nowrap px-5 py-3 font-mono font-semibold text-foreground">
                      {money(r.approvedAmount ?? r.requestedAmount)}
                    </td>
                    <td className="px-5 py-3 text-muted-foreground">{r.method === "PAYHERE" ? "Card (PayHere)" : "Bank transfer"}</td>
                    <td className="px-5 py-3">
                      <span
                        className={`rounded px-2 py-0.5 text-xs font-medium ${
                          r.status === "REFUNDED"
                            ? "bg-green-500/10 text-green-400"
                            : r.status === "REJECTED" || r.status === "CANCELLED"
                              ? "bg-red-500/10 text-red-400"
                              : r.status === "APPROVED"
                                ? "bg-blue-500/10 text-blue-400"
                                : "bg-yellow-500/10 text-yellow-400"
                        }`}
                      >
                        {REFUND_STATUS_LABELS[r.status]}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}
