import Link from "next/link"

export default function CheckoutCancelPage() {
  return (
    <div className="mx-auto max-w-lg px-6 py-24 text-center">
      <h1
        className="text-3xl text-foreground"
        style={{ fontFamily: "var(--font-display)" }}
      >
        Payment Cancelled
      </h1>
      <p className="mt-3 text-sm text-muted-foreground">
        Your payment was cancelled. Your cart has been saved.
      </p>
      <div className="mt-8 flex flex-col gap-3">
        <Link
          href="/cart"
          className="bg-primary text-primary-foreground px-6 py-3 text-sm font-semibold hover:bg-primary/85 transition-colors rounded-lg"
        >
          Return to Cart
        </Link>
        <Link
          href="/products"
          className="border border-border px-6 py-3 text-sm font-semibold text-foreground hover:border-primary transition-colors rounded-lg"
        >
          Continue Shopping
        </Link>
      </div>
    </div>
  )
}