import Link from "next/link"

export default function StoreNotFound() {
  return (
    <div className="mx-auto max-w-2xl px-6 py-24 text-center">
      <p className="text-sm text-muted-foreground mb-4">
        404
      </p>
      <h1
        className="text-3xl md:text-4xl text-foreground mb-4"
        style={{ fontFamily: "var(--font-display)" }}
      >
        Page not found
      </h1>
      <p className="text-sm text-muted-foreground leading-relaxed mb-10">
        The page you&apos;re looking for doesn&apos;t exist, or may have been
        moved.
      </p>
      <div className="flex items-center justify-center gap-6">
        <Link
          href="/"
          className="bg-primary text-primary-foreground px-6 py-3 text-sm font-semibold hover:bg-primary/85 transition-colors rounded-lg"
        >
          Back to Home
        </Link>
        <Link
          href="/products"
          className="text-sm text-foreground border-b border-primary pb-0.5"
        >
          Shop All Products
        </Link>
      </div>
    </div>
  )
}
