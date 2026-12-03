import { createClient } from "@/engine/lib/supabase/server";
import { prisma } from "@/engine/lib/prisma";
import { redirect } from "next/navigation";
import Link from "next/link";
import { SignOutButton } from "@/engine/components/account/SignOutButton";

export default async function AccountPage() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();

  if (!data.user) redirect("/login");

  const [customer, orderCount] = await Promise.all([
    prisma.customer.findUnique({
      where: { id: data.user.id },
      include: {
        orders: {
          orderBy: { createdAt: "desc" },
          take: 5,
          include: { items: true },
        },
        _count: { select: { wishlistItems: true } },
      },
    }),
    prisma.order.count({
      where: {
        customerId: data.user.id,
        NOT: {
          AND: [{ status: "PENDING" }, { paymentStatus: "PENDING" }],
        },
      },
    }),
  ]);

  if (!customer) redirect("/login");

  function formatLKR(amount: number) {
    return new Intl.NumberFormat("en-LK", {
      style: "currency",
      currency: "LKR",
      minimumFractionDigits: 0,
    }).format(amount);
  }

  return (
    <div className="mx-auto max-w-4xl px-6 py-12">
      <div className="flex items-start justify-between mb-10">
        <div>
          <h1
            className="text-3xl md:text-4xl text-foreground"
            style={{ fontFamily: "var(--font-display)" }}
          >
            My Account
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {customer.firstName} {customer.lastName} · {customer.email}
          </p>
        </div>
        <SignOutButton />
      </div>

      {/* Quick Stats */}
      <div className="grid grid-cols-3 gap-4 mb-10">
        <div className="border border-border p-5 bg-card rounded-md">
          <p className="text-xs text-muted-foreground">
            Orders
          </p>
          <p
            className="mt-2 text-2xl text-foreground"
            style={{ fontFamily: "var(--font-display)" }}
          >
            {orderCount}
          </p>
        </div>
        <div className="border border-border p-5 bg-card rounded-md">
          <p className="text-xs text-muted-foreground">
            Wishlist
          </p>
          <p
            className="mt-2 text-2xl text-foreground"
            style={{ fontFamily: "var(--font-display)" }}
          >
            {customer._count.wishlistItems}
          </p>
        </div>
        <div className="border border-border p-5 bg-card rounded-md">
          <p className="text-xs text-muted-foreground">
            Member Since
          </p>
          <p
            className="mt-2 text-lg text-foreground"
            style={{ fontFamily: "var(--font-display)" }}
          >
            {new Date(customer.createdAt).toLocaleDateString("en-LK", {
              month: "short",
              year: "numeric",
            })}
          </p>
        </div>
      </div>

      {/* Quick Links */}
      <div className="grid grid-cols-2 gap-3 mb-10">
        <Link
          href="/account/orders"
          className="flex items-center justify-between border border-border p-4 hover:border-primary transition-colors group bg-card rounded-md"
        >
          <span className="text-sm font-medium text-foreground">
            Order History
          </span>
          <span className="text-muted-foreground group-hover:text-foreground">→</span>
        </Link>
        <Link
          href="/account/wishlist"
          className="flex items-center justify-between border border-border p-4 hover:border-primary transition-colors group bg-card rounded-md"
        >
          <span className="text-sm font-medium text-foreground">Wishlist</span>
          <span className="text-muted-foreground group-hover:text-foreground">→</span>
        </Link>
        <Link
          href="/account/addresses"
          className="flex items-center justify-between border border-border p-4 hover:border-primary transition-colors group bg-card rounded-md"
        >
          <span className="text-sm font-medium text-foreground">
            Saved Addresses
          </span>
          <span className="text-muted-foreground group-hover:text-foreground">→</span>
        </Link>
        <Link
          href="/account/profile"
          className="flex items-center justify-between border border-border p-4 hover:border-primary transition-colors group bg-card rounded-md"
        >
          <span className="text-sm font-medium text-foreground">
            Profile Settings
          </span>
          <span className="text-muted-foreground group-hover:text-foreground">→</span>
        </Link>
      </div>

      {/* Recent Orders */}
      <div>
        <div className="flex items-baseline justify-between mb-5">
          <h2
            className="text-xl text-foreground"
            style={{ fontFamily: "var(--font-display)" }}
          >
            Recent Orders
          </h2>
          <Link
            href="/account/orders"
            className="text-sm text-muted-foreground hover:text-foreground border-b border-muted-foreground"
          >
            View All
          </Link>
        </div>

        {customer.orders.length === 0 ? (
          <div className="border border-border p-10 text-center rounded-lg">
            <p className="text-sm text-muted-foreground">No orders yet.</p>
            <Link
              href="/products"
              className="mt-4 inline-block text-sm text-foreground border-b border-primary"
            >
              Start Shopping
            </Link>
          </div>
        ) : (
          <div className="divide-y divide-border border border-border">
            {customer.orders.map((order) => (
              <Link
                key={order.id}
                href={`/account/orders/${order.id}`}
                className="flex items-center justify-between p-4 hover:bg-muted transition-colors group"
              >
                <div>
                  <p className="text-sm font-medium text-foreground">
                    {order.orderNumber}
                  </p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {order.items.length} item
                    {order.items.length !== 1 ? "s" : ""} ·{" "}
                    {new Date(order.createdAt).toLocaleDateString("en-LK", {
                      year: "numeric",
                      month: "short",
                      day: "numeric",
                    })}
                  </p>
                </div>
                <div className="text-right">
                  <p className="text-sm font-medium text-foreground">
                    {formatLKR(Number(order.total))}
                  </p>
                  <span
                    className={`text-xs ${
                      order.status === "DELIVERED"
                        ? "text-green-400"
                        : order.status === "CANCELLED"
                          ? "text-red-500"
                          : order.status === "SHIPPED"
                            ? "text-blue-400"
                            : "text-muted-foreground"
                    }`}
                  >
                    {order.status}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
