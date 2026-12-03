import { createClient } from "@/engine/lib/supabase/server";
import { formatVariantSummary } from "@/lib/variants";
import { prisma } from "@/engine/lib/prisma";
import { redirect, notFound } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { OrderStatusTimeline } from "@/engine/components/orders/OrderStatusTimeline";
import { CustomerRefunds } from "@/engine/components/refunds/CustomerRefunds";

export default async function OrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();

  if (!data.user) redirect("/login");

  const order = await prisma.order.findUnique({
    where: { id, customerId: data.user.id },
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
      shippingAddress: true,
      payment: true,
      refunds: { include: { items: true }, orderBy: { createdAt: "desc" } },
    },
  });

  if (!order) notFound();

  function formatLKR(amount: number) {
    return new Intl.NumberFormat("en-LK", {
      style: "currency",
      currency: "LKR",
      minimumFractionDigits: 0,
    }).format(amount);
  }

  return (
    <div className="mx-auto max-w-3xl px-6 py-12">
      <div className="flex items-center gap-3 mb-10">
        <Link
          href="/account"
          className="text-sm text-muted-foreground hover:text-foreground"
        >
          Account
        </Link>
        <span className="text-muted-foreground/40">/</span>
        <Link
          href="/account/orders"
          className="text-sm text-muted-foreground hover:text-foreground"
        >
          Orders
        </Link>
        <span className="text-muted-foreground/40">/</span>
        <span className="text-sm text-foreground">
          {order.orderNumber}
        </span>
      </div>

      <div className="flex items-start justify-between mb-8">
        <div>
          <h1
            className="text-2xl md:text-3xl text-foreground"
            style={{ fontFamily: "var(--font-display)" }}
          >
            {order.orderNumber}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Placed on{" "}
            {new Date(order.createdAt).toLocaleDateString("en-LK", {
              year: "numeric",
              month: "long",
              day: "numeric",
            })}
          </p>
        </div>
        <div className="text-right">
          <span
            className={`inline-block rounded-md text-xs font-medium px-3 py-1 ${
              order.status === "DELIVERED"
                ? "bg-green-500/10 text-green-400"
                : order.status === "CANCELLED" || order.status === "REFUNDED"
                  ? "bg-red-500/10 text-red-400"
                  : order.status === "SHIPPED" || order.status === "PROCESSING"
                    ? "bg-blue-500/10 text-blue-400"
                    : "bg-yellow-500/10 text-yellow-400"
            }`}
          >
            {{
              PENDING: order.paymentStatus === "FAILED" ? "Payment Failed" : "Awaiting Payment",
              PROCESSING: "Preparing",
              SHIPPED: "Shipped",
              DELIVERED: "Delivered",
              CANCELLED: "Cancelled",
              REFUNDED: "Refunded",
            }[order.status]}
          </span>
        </div>
      </div>

      <OrderStatusTimeline
        orderId={order.id}
        status={order.status}
        paymentStatus={order.paymentStatus}
        paymentMethod={order.paymentMethod}
        createdAt={order.createdAt}
        updatedAt={order.updatedAt}
        paidAt={order.payment?.notifyReceivedAt ?? null}
        shippedAt={order.shippedAt}
        deliveredAt={order.deliveredAt}
        // Same 50-minute window as resumeOrderPayment in engine/api/checkout.ts
        canResume={Date.now() - new Date(order.createdAt).getTime() < 50 * 60 * 1000}
      />

      {/* Items */}
      <div className="border border-border divide-y divide-border mb-6">
        {order.items.map((item) => {
          const attrs = item.variant.attributes as Record<string, string>;
          const image = item.variant.product.images[0];
          return (
            <div key={item.id} className="flex gap-4 p-4">
              <div className="relative w-16 h-20 bg-muted shrink-0">
                {image ? (
                  <Image
                    src={image.url}
                    alt={item.variant.product.name}
                    fill
                    sizes="64px"
                    className="object-cover"
                  />
                ) : (
                  <div className="absolute inset-0 bg-muted" />
                )}
              </div>
              <div className="flex-1">
                <p className="text-sm font-medium text-foreground">
                  {item.variant.product.name}
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {formatVariantSummary(attrs)}
                </p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Qty: {item.quantity}
                </p>
              </div>
              <p className="text-sm font-medium text-foreground">
                {formatLKR(Number(item.totalPrice))}
              </p>
            </div>
          );
        })}
      </div>

      <div className="grid md:grid-cols-2 gap-6 mb-6">
        {/* Shipping Address */}
        <div className="border border-border p-5 bg-card rounded-md">
          <p className="text-xs text-muted-foreground mb-3">
            Shipping Address
          </p>
          <p className="text-sm font-medium text-foreground">
            {order.shippingAddress.fullName}
          </p>
          <p className="text-sm text-muted-foreground mt-1">
            {order.shippingAddress.addressLine1}
          </p>
          {order.shippingAddress.addressLine2 && (
            <p className="text-sm text-muted-foreground">
              {order.shippingAddress.addressLine2}
            </p>
          )}
          <p className="text-sm text-muted-foreground">
            {order.shippingAddress.city}, {order.shippingAddress.district}
          </p>
          <p className="text-sm text-muted-foreground">
            {order.shippingAddress.phone}
          </p>
        </div>

        {/* Payment Info */}
        <div className="border border-border p-5 bg-card rounded-md">
          <p className="text-xs text-muted-foreground mb-3">
            Payment
          </p>
          <div className="flex items-center gap-3 mb-3">
            <span
              className={`text-xs px-2 py-0.5 ${
                order.paymentStatus === "COMPLETED"
                  ? "bg-green-500/10 text-green-400"
                  : order.paymentStatus === "FAILED"
                    ? "bg-red-500/10 text-red-500"
                    : order.paymentStatus === "CANCELLED"
                      ? "bg-red-500/10 text-red-500"
                      : order.paymentStatus === "CHARGEDBACK"
                        ? "bg-red-500/10 text-red-500"
                        : "bg-yellow-500/10 text-yellow-400"
              }`}
            >
              {order.paymentStatus === "COMPLETED"
                ? "Paid"
                : order.paymentStatus === "FAILED"
                  ? "Payment Failed"
                  : order.paymentStatus === "CANCELLED"
                    ? "Payment Cancelled"
                    : order.paymentStatus === "CHARGEDBACK"
                      ? "Charged Back"
                      : "Awaiting Payment"}
            </span>
          </div>
          {order.payment?.payherePaymentId && (
            <p className="text-sm text-muted-foreground">
              Reference: {order.payment.payherePaymentId}
            </p>
          )}
          {order.paymentMethod && (
            <p className="text-sm text-muted-foreground mt-1">
              Method: {order.paymentMethod.replace("_", " ")}
            </p>
          )}
        </div>
      </div>

      {/* Order Summary */}
      <div className="border border-border p-5 space-y-2 bg-card rounded-md">
        <div className="flex justify-between text-sm text-muted-foreground">
          <span>Subtotal</span>
          <span>{formatLKR(Number(order.subtotal))}</span>
        </div>
        <div className="flex justify-between text-sm text-muted-foreground">
          <span>Shipping</span>
          <span>
            {Number(order.shippingFee) === 0
              ? "Free"
              : formatLKR(Number(order.shippingFee))}
          </span>
        </div>
        {Number(order.discount) > 0 && (
          <div className="flex justify-between text-sm text-green-400">
            <span>Discount</span>
            <span>{formatLKR(Number(order.discount))}</span>
          </div>
        )}
        <div className="flex justify-between text-sm font-medium text-foreground border-t border-border pt-2">
          <span>Total</span>
          <span>{formatLKR(Number(order.total))}</span>
        </div>
      </div>

      <CustomerRefunds
        orderId={order.id}
        order={order}
        refunds={order.refunds}
        itemNames={Object.fromEntries(order.items.map((i) => [i.id, i.variant.product.name]))}
      />
    </div>
  );
}
