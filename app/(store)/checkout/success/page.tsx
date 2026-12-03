import Link from "next/link"

export default async function CheckoutSuccessPage({
  searchParams,
}: {
  searchParams: Promise<{ order?: string; method?: string }>
}) {
  const { method } = await searchParams
  const isCod = method === "cod"

  return (
    <div className="mx-auto max-w-lg px-6 py-24 text-center">
      <div className="w-12 h-12 bg-primary rounded-full flex items-center justify-center mx-auto mb-6">
        <svg className="w-6 h-6 text-primary-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
        </svg>
      </div>
      <h1
        className="text-3xl text-foreground"
        style={{ fontFamily: "var(--font-display)" }}
      >
        Order Confirmed
      </h1>
      <p className="mt-3 text-sm text-muted-foreground">
        {isCod
          ? "Thank you for your order. Please have the exact amount ready for the courier when it arrives."
          : "Thank you for your purchase. Your order is being processed."}
      </p>
      <div className="mt-8 flex flex-col gap-3">
        <Link
          href="/account/orders"
          className="bg-primary text-primary-foreground px-6 py-3 text-sm font-semibold hover:bg-primary/85 transition-colors rounded-lg"
        >
          View Orders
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