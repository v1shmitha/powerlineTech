import { prisma } from "@/engine/lib/prisma"
import Link from "next/link"

function formatLKR(amount: number) {
  return new Intl.NumberFormat("en-LK", {
    style: "currency",
    currency: "LKR",
    minimumFractionDigits: 0,
  }).format(amount)
}

export default async function AdminCouponsPage() {
  const coupons = await prisma.coupon.findMany({
    orderBy: { createdAt: "desc" },
  })

  const now = new Date()

  return (
    <div>
      <div className="flex items-center justify-between">
        <h1 className="text-xl font-semibold">Coupons</h1>
        <Link
          href="/admin/coupons/new"
          className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
        >
          + Add Coupon
        </Link>
      </div>

      <div className="mt-6 overflow-hidden rounded-lg border bg-card">
        <table className="w-full text-sm">
          <thead className="border-b bg-muted text-left text-muted-foreground">
            <tr>
              <th className="px-4 py-3 font-medium">Code</th>
              <th className="px-4 py-3 font-medium">Discount</th>
              <th className="px-4 py-3 font-medium">Min. Order</th>
              <th className="px-4 py-3 font-medium">Uses</th>
              <th className="px-4 py-3 font-medium">Expires</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium"></th>
            </tr>
          </thead>
          <tbody>
            {coupons.length === 0 && (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-muted-foreground/70">
                  No coupons yet.
                </td>
              </tr>
            )}
            {coupons.map((coupon) => {
              const expired = coupon.expiresAt ? coupon.expiresAt < now : false
              const maxedOut = coupon.maxUses !== null && coupon.usedCount >= coupon.maxUses
              const isLive = coupon.isActive && !expired && !maxedOut

              return (
                <tr key={coupon.id} className="border-b last:border-0">
                  <td className="px-4 py-3 font-mono font-medium">{coupon.code}</td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {coupon.discountType === "PERCENTAGE"
                      ? `${Number(coupon.discountValue)}%`
                      : formatLKR(Number(coupon.discountValue))}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {Number(coupon.minOrderValue) > 0
                      ? formatLKR(Number(coupon.minOrderValue))
                      : "—"}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {coupon.usedCount}
                    {coupon.maxUses !== null ? ` / ${coupon.maxUses}` : ""}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground">
                    {coupon.expiresAt
                      ? new Intl.DateTimeFormat("en-LK", { dateStyle: "medium" }).format(coupon.expiresAt)
                      : "—"}
                  </td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2 py-1 text-xs font-medium ${
                        isLive
                          ? "bg-green-500/15 text-green-400"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {!coupon.isActive
                        ? "Inactive"
                        : expired
                          ? "Expired"
                          : maxedOut
                            ? "Limit reached"
                            : "Active"}
                    </span>
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      href={`/admin/coupons/${coupon.id}`}
                      className="text-sm font-medium underline"
                    >
                      Edit
                    </Link>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
