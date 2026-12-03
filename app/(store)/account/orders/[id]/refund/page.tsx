import Link from "next/link"
import { notFound, redirect } from "next/navigation"
import type { Metadata } from "next"
import { createClient } from "@/engine/lib/supabase/server"
import { prisma } from "@/engine/lib/prisma"
import { formatVariantSummary } from "@/lib/variants"
import {
  customerRefundEligibility,
  isCodOrder,
  itemRefundAmount,
  maxRefundable,
  refundableQuantities,
} from "@/lib/refunds"
import { RefundRequestForm } from "@/engine/components/refunds/RefundRequestForm"

export const metadata: Metadata = { title: "Request a refund", robots: { index: false } }

export default async function RefundRequestPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const supabase = await createClient()
  const { data } = await supabase.auth.getUser()
  if (!data.user) redirect(`/login?next=/account/orders/${id}/refund`)

  const order = await prisma.order.findFirst({
    where: { id, customerId: data.user.id },
    include: {
      items: { include: { variant: { include: { product: { include: { images: { where: { isPrimary: true }, take: 1 } } } } } } },
      refunds: { include: { items: true } },
    },
  })
  if (!order) notFound()

  const eligibility = customerRefundEligibility(order)
  const left = refundableQuantities(order)

  const items = order.items
    .filter((i) => (left.get(i.id) ?? 0) > 0)
    .map((i) => ({
      id: i.id,
      name: i.variant.product.name,
      variant: formatVariantSummary(i.variant.attributes as Record<string, string>),
      imageUrl: i.variant.product.images[0]?.url ?? null,
      maxQuantity: left.get(i.id) ?? 0,
      unitRefund: Number(itemRefundAmount(order, i.id, 1)),
    }))

  return (
    <div className="mx-auto max-w-2xl px-6 py-12">
      <nav className="mb-8 flex items-center gap-3 text-sm text-muted-foreground">
        <Link href="/account/orders" className="hover:text-foreground">Orders</Link>
        <span className="text-muted-foreground/40">/</span>
        <Link href={`/account/orders/${order.id}`} className="hover:text-foreground">{order.orderNumber}</Link>
        <span className="text-muted-foreground/40">/</span>
        <span className="text-foreground">Refund</span>
      </nav>

      <h1 className="text-3xl font-bold tracking-tight text-foreground">Request a refund</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Order {order.orderNumber}. We review every request and usually reply within 2 business days.{" "}
        <Link href="/returns-policy" className="underline underline-offset-2 hover:text-foreground">
          Returns policy
        </Link>
      </p>

      <div className="mt-8">
        {eligibility.ok ? (
          <RefundRequestForm
            orderId={order.id}
            items={items}
            isCod={isCodOrder(order)}
            maxTotal={Number(maxRefundable(order))}
          />
        ) : (
          <div className="rounded-lg border border-border bg-card p-6 text-sm text-muted-foreground">
            <p>{eligibility.reason}</p>
            <Link
              href={`/account/orders/${order.id}`}
              className="mt-4 inline-block font-medium text-foreground underline underline-offset-2"
            >
              Back to order
            </Link>
          </div>
        )}
      </div>
    </div>
  )
}
