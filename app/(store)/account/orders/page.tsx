import { createClient } from "@/engine/lib/supabase/server";
import { prisma } from "@/engine/lib/prisma";
import { redirect } from "next/navigation";
import Link from "next/link";
import { ResumeOrderButton } from "@/engine/components/account/ResumeOrderButton";
import { CancelOrderButton } from "@/engine/components/account/CancelOrderButton";
import { ConfirmDeliveredButton } from "@/engine/components/account/ConfirmDeliveredButton";

export default async function OrdersPage() {
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();

  if (!data.user) redirect("/login");

  const orders = await prisma.order.findMany({
    where: {
      customerId: data.user.id,
    },
    include: {
      items: {
        include: {
          variant: {
            include: {
              product: {
                include: {
                  images: { where: { isPrimary: true }, take: 1 },
                },
              },
            },
          },
        },
      },
      payment: true,
    },
    orderBy: { createdAt: "desc" },
  });

  function formatLKR(amount: number) {
    return new Intl.NumberFormat("en-LK", {
      style: "currency",
      currency: "LKR",
      minimumFractionDigits: 0,
    }).format(amount);
  }

  return (
    <div className="mx-auto max-w-4xl px-6 py-12">
      <div className="flex items-center gap-3 mb-10">
        <Link
          href="/account"
          className="text-sm text-muted-foreground hover:text-foreground"
        >
          Account
        </Link>
        <span className="text-muted-foreground/40">/</span>
        <span className="text-sm text-foreground">
          Orders
        </span>
      </div>

      <h1
        className="text-3xl md:text-4xl text-foreground mb-8"
        style={{ fontFamily: "var(--font-display)" }}
      >
        Order History
      </h1>

      {orders.length === 0 ? (
        <div className="border border-border p-16 text-center rounded-lg">
          <p className="text-sm text-muted-foreground">No orders yet.</p>
          <Link
            href="/products"
            className="mt-6 inline-block bg-primary text-primary-foreground px-6 py-3 text-sm font-semibold rounded-lg"
          >
            Start Shopping
          </Link>
        </div>
      ) : (
        <div className="space-y-3">
          {orders.map((order) => {
            const isPending =
              order.status === "PENDING" && order.paymentStatus === "PENDING";

            const isFailed = order.paymentStatus === "FAILED";

            // Matches RESUME_WINDOW_MINUTES in engine/api/checkout.ts; older
            // unpaid orders are cancelled by the stale-order cleanup.
            const canResume =
              (isPending || isFailed) &&
              order.status === "PENDING" &&
              Date.now() - new Date(order.createdAt).getTime() < 50 * 60 * 1000;

            return (
              <div
                key={order.id}
                className={`rounded-md border p-5 ${
                  isPending || isFailed
                    ? "border-border bg-muted/40"
                    : "border-border"
                }`}
              >
                <div className="flex items-start justify-between">
                  <div>
                    <p className="text-sm font-medium text-foreground">
                      {order.orderNumber}
                    </p>
                    <p className="text-xs text-muted-foreground mt-1">
                      {order.items.length} item
                      {order.items.length !== 1 ? "s" : ""} ·{" "}
                      {new Date(order.createdAt).toLocaleDateString("en-LK", {
                        year: "numeric",
                        month: "long",
                        day: "numeric",
                      })}
                    </p>
                    <div className="mt-2">
                      <span
                        className={`text-xs px-2 py-0.5 ${
                          order.status === "DELIVERED"
                            ? "bg-green-500/10 text-green-400"
                            : order.status === "CANCELLED"
                              ? "bg-red-500/10 text-red-500"
                              : order.status === "SHIPPED"
                                ? "bg-blue-500/10 text-blue-400"
                                : order.status === "PROCESSING"
                                  ? "bg-blue-500/10 text-blue-400"
                                  : isPending
                                    ? "bg-yellow-500/10 text-yellow-400"
                                    : "bg-muted text-muted-foreground"
                        }`}
                      >
                        {order.status === "CANCELLED"
                          ? "Cancelled"
                          : order.status === "PROCESSING"
                            ? "Preparing"
                            : order.status === "SHIPPED"
                              ? "Shipped"
                              : order.status === "DELIVERED"
                                ? "Delivered"
                                : isPending
                                  ? "Awaiting Payment"
                                  : order.status === "REFUNDED"
                                    ? "Refunded"
                                    : order.status}
                      </span>
                    </div>
                  </div>

                  <div className="text-right space-y-2">
                    <p className="text-sm font-medium text-foreground">
                      {formatLKR(Number(order.total))}
                    </p>

                    {order.status === "CANCELLED" ? (
                      <Link
                        href={`/account/orders/${order.id}`}
                        className="text-sm text-muted-foreground hover:text-foreground border-b border-muted-foreground"
                      >
                        View Details
                      </Link>
                    ) : isPending || isFailed ? (
                      <div className="flex flex-col items-end gap-2">
                        {canResume ? (
                          <ResumeOrderButton orderId={order.id} />
                        ) : (
                          <p className="text-xs text-muted-foreground">Payment window expired</p>
                        )}
                        <CancelOrderButton orderId={order.id} />
                      </div>
                    ) : (
                      <div className="flex flex-col items-end gap-2">
                        {order.status === "SHIPPED" && (
                          <ConfirmDeliveredButton orderId={order.id} size="sm" />
                        )}
                        <Link
                          href={`/account/orders/${order.id}`}
                          className="text-sm text-muted-foreground hover:text-foreground border-b border-muted-foreground"
                        >
                          {order.status === "SHIPPED" ? "Track Order" : "View Details"}
                        </Link>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
