import { prisma } from "@/engine/lib/prisma"
import Link from "next/link"
import { AlertTriangle } from "lucide-react"

const LOW_STOCK_THRESHOLD = 5

function formatLKR(amount: number) {
  return new Intl.NumberFormat("en-LK", {
    style: "currency",
    currency: "LKR",
    minimumFractionDigits: 0,
  }).format(amount)
}

export default async function AdminDashboardPage() {
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000)

  const [
    revenueResult,
    revenueThisWeekResult,
    totalOrders,
    ordersThisWeek,
    totalProducts,
    totalCustomers,
    lowStockVariants,
  ] = await Promise.all([
    prisma.order.aggregate({
      where: { paymentStatus: "COMPLETED" },
      _sum: { total: true },
    }),
    prisma.order.aggregate({
      where: { paymentStatus: "COMPLETED", createdAt: { gte: sevenDaysAgo } },
      _sum: { total: true },
    }),
    prisma.order.count(),
    prisma.order.count({ where: { createdAt: { gte: sevenDaysAgo } } }),
    prisma.product.count({ where: { isActive: true } }),
    prisma.customer.count({ where: { role: "CUSTOMER" } }),
    prisma.productVariant.findMany({
      where: { isActive: true, stock: { lte: LOW_STOCK_THRESHOLD } },
      include: { product: { select: { id: true, name: true } } },
      orderBy: { stock: "asc" },
      take: 8,
    }),
  ])

  const totalRevenue = Number(revenueResult._sum.total ?? 0)
  const revenueThisWeek = Number(revenueThisWeekResult._sum.total ?? 0)

  const stats = [
    {
      label: "Total Revenue",
      value: formatLKR(totalRevenue),
      sublabel: `${formatLKR(revenueThisWeek)} this week`,
    },
    {
      label: "Total Orders",
      value: totalOrders.toString(),
      sublabel: `${ordersThisWeek} this week`,
    },
    { label: "Total Products", value: totalProducts.toString() },
    { label: "Total Customers", value: totalCustomers.toString() },
  ]

  return (
    <div>
      <h1 className="text-xl font-semibold">Dashboard</h1>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className="rounded-lg border bg-card p-4">
            <p className="text-sm text-muted-foreground">{stat.label}</p>
            <p className="mt-2 text-2xl font-semibold">{stat.value}</p>
            {stat.sublabel && (
              <p className="mt-1 text-xs text-muted-foreground/70">{stat.sublabel}</p>
            )}
          </div>
        ))}
      </div>

      <div className="mt-6 rounded-lg border bg-card">
        <div className="flex items-center gap-2 border-b px-6 py-4">
          <AlertTriangle className="h-4 w-4 text-amber-500" />
          <h2 className="font-semibold text-foreground">Low Stock</h2>
          <span className="text-xs text-muted-foreground/70">
            ({LOW_STOCK_THRESHOLD} units or fewer)
          </span>
        </div>

        {lowStockVariants.length === 0 ? (
          <p className="px-6 py-8 text-center text-sm text-muted-foreground/70">
            All variants are well stocked.
          </p>
        ) : (
          <div className="divide-y">
            {lowStockVariants.map((variant) => (
              <Link
                key={variant.id}
                href={`/admin/products/${variant.product.id}`}
                className="flex items-center justify-between px-6 py-3 text-sm hover:bg-muted/40 transition-colors"
              >
                <div>
                  <p className="font-medium text-foreground">
                    {variant.product.name}
                  </p>
                  <p className="text-xs text-muted-foreground font-mono mt-0.5">
                    SKU: {variant.sku}
                  </p>
                </div>
                <span
                  className={`rounded-full px-2 py-1 text-xs font-medium ${
                    variant.stock === 0
                      ? "bg-red-500/15 text-red-400"
                      : "bg-amber-500/15 text-amber-400"
                  }`}
                >
                  {variant.stock === 0 ? "Out of stock" : `${variant.stock} left`}
                </span>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
