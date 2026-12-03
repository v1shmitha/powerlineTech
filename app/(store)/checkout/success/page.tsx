import Link from "next/link"
import { CheckCircle2, Clock, XCircle } from "lucide-react"
import { createClient } from "@/engine/lib/supabase/server"
import { prisma } from "@/engine/lib/prisma"
import PaymentStatusRefresher from "./PaymentStatusRefresher"

// Always read the latest payment status; never serve a cached copy.
export const dynamic = "force-dynamic"

type View = "cod" | "paid" | "pending" | "failed" | "unknown"

export default async function CheckoutSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ order?: string; method?: string }>
}) {
  const { order: orderId, method } = await searchParams

  let view: View = method === "cod" ? "cod" : "unknown"
  let orderNumber: string | null = null

  // Card payments: the redirect back from PayHere is not proof of payment.
  // Only the signed notify call (app/api/payhere/notify) marks an order paid,
  // so show what the database actually says, for the signed-in owner only.
  if (orderId) {
    const supabase = await createClient()
    const { data } = await supabase.auth.getUser()
    if (data.user) {
      const order = await prisma.order.findFirst({
        where: { id: orderId, customerId: data.user.id },
        select: { orderNumber: true, paymentStatus: true, paymentMethod: true },
      })
      if (order) {
        orderNumber = order.orderNumber
        if (method !== "cod") {
          view =
            order.paymentStatus === "COMPLETED"
              ? "paid"
              : order.paymentStatus === "PENDING"
                ? "pending"
                : "failed"
        }
      }
    }
  }

  const content: Record<View, { icon: typeof CheckCircle2; tone: string; title: string; text: string }> = {
    cod: {
      icon: CheckCircle2,
      tone: "bg-primary text-primary-foreground",
      title: "Order Confirmed",
      text: "Thank you for your order. Please have the exact amount ready for the courier when it arrives.",
    },
    paid: {
      icon: CheckCircle2,
      tone: "bg-emerald-600 text-white",
      title: "Payment Confirmed",
      text: "Thank you for your purchase. Your payment was received and your order is being processed. A confirmation email is on its way.",
    },
    pending: {
      icon: Clock,
      tone: "bg-muted text-primary",
      title: "Confirming Your Payment",
      text: "Thanks! We're waiting for PayHere to confirm your payment. This usually takes a few seconds.",
    },
    failed: {
      icon: XCircle,
      tone: "bg-red-500/15 text-red-400",
      title: "Payment Not Completed",
      text: "Your payment didn't go through, so you have not been charged for this order. You can try again from your cart.",
    },
    unknown: {
      icon: CheckCircle2,
      tone: "bg-primary text-primary-foreground",
      title: "Thank You",
      text: "Your order has been received. You can check its status in your account.",
    },
  }

  const { icon: Icon, tone, title, text } = content[view]

  return (
    <div className="mx-auto max-w-lg px-6 py-24 text-center">
      <div className={`mx-auto mb-6 flex h-14 w-14 items-center justify-center rounded-full ${tone}`}>
        <Icon className="h-7 w-7" />
      </div>
      <h1 className="text-3xl font-bold text-foreground">{title}</h1>
      {orderNumber && (
        <p className="mt-2 font-mono text-sm text-muted-foreground">Order {orderNumber}</p>
      )}
      <p className="mt-3 text-sm text-muted-foreground">{text}</p>

      {view === "pending" && <PaymentStatusRefresher />}

      <div className="mt-8 flex flex-col gap-3">
        <Link
          href={view === "failed" ? "/cart" : "/account/orders"}
          className="rounded-lg bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/85"
        >
          {view === "failed" ? "Back to Cart" : "View Orders"}
        </Link>
        <Link
          href="/products"
          className="rounded-lg border border-border px-6 py-3 text-sm font-semibold text-foreground transition-colors hover:border-primary"
        >
          Continue Shopping
        </Link>
      </div>
    </div>
  )
}
