import { prisma } from "@/engine/lib/prisma"
import Image from "next/image"
import Link from "next/link"
import type { Metadata } from "next"

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>
}): Promise<Metadata> {
  const { q } = await searchParams
  return {
    title: q ? `Search: ${q}` : "Search",
    // Search result pages are thin/duplicate content — keep them out of the index.
    robots: { index: false, follow: true },
  }
}

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>
}) {
  const { q } = await searchParams

  const products = q
    ? await prisma.product.findMany({
        where: {
          isActive: true,
          OR: [
            { name: { contains: q, mode: "insensitive" } },
            { description: { contains: q, mode: "insensitive" } },
            { tags: { has: q.toLowerCase() } },
            { category: { name: { contains: q, mode: "insensitive" } } },
          ],
        },
        include: {
          images: { where: { isPrimary: true }, take: 1 },
          category: true,
        },
        take: 24,
      })
    : []

  function formatLKR(amount: number) {
    return new Intl.NumberFormat("en-LK", {
      style: "currency",
      currency: "LKR",
      minimumFractionDigits: 0,
    }).format(amount)
  }

  return (
    <div className="mx-auto max-w-7xl px-6 py-12">

      {/* Search Input */}
      <form method="GET" className="mb-12">
        <div className="flex border-b border-primary max-w-xl">
          <input
            name="q"
            defaultValue={q ?? ""}
            placeholder="Search products..."
            autoFocus
            className="flex-1 py-3 text-lg bg-transparent outline-none text-foreground placeholder-muted-foreground"
            style={{ fontFamily: "var(--font-display)" }}
          />
          <button
            type="submit"
            className="text-sm text-muted-foreground hover:text-foreground pb-3 transition-colors"
          >
            Search
          </button>
        </div>
      </form>

      {q && (
        <div className="mb-8">
          <p className="text-sm text-muted-foreground">
            {products.length === 0
              ? `No results for "${q}"`
              : `${products.length} result${products.length !== 1 ? "s" : ""} for "${q}"`}
          </p>
        </div>
      )}

      {products.length > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
          {products.map((product) => {
            const image = product.images[0]
            return (
              <Link
                key={product.id}
                href={`/products/${product.slug}`}
                className="card-hover group flex flex-col overflow-hidden rounded-xl border border-border bg-card"
              >
                <div className="relative aspect-square bg-muted overflow-hidden">
                  {image ? (
                    <Image
                      src={image.url}
                      alt={product.name}
                      fill
                      sizes="(max-width: 768px) 50vw, (max-width: 1280px) 25vw, 300px"
                      className="object-cover transition-transform duration-700 group-hover:scale-110"
                    />
                  ) : (
                    <div className="absolute inset-0 bg-muted" />
                  )}
                </div>
                <div className="flex flex-1 flex-col gap-1 p-3">
                  <p className="text-xs text-muted-foreground">
                    {product.category.name}
                  </p>
                  <p className="line-clamp-2 text-sm font-medium text-foreground group-hover:text-primary transition-colors">
                    {product.name}
                  </p>
                  <p className="mt-auto pt-2 font-mono text-base font-semibold text-foreground">
                    {formatLKR(Number(product.basePrice))}
                  </p>
                </div>
              </Link>
            )
          })}
        </div>
      )}

      {!q && (
        <div className="py-12 text-center">
          <p className="text-muted-foreground text-sm">
            Start typing to search products.
          </p>
        </div>
      )}
    </div>
  )
}