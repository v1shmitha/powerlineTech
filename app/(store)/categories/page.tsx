import { prisma } from "@/engine/lib/prisma"
import Link from "next/link"
import type { Metadata } from "next"
import { absoluteUrl, SITE_NAME } from "@/engine/lib/seo"

// Rebuilt at most every 5 minutes so new/renamed categories appear without a redeploy.
export const revalidate = 300

export const metadata: Metadata = {
  title: "Shop by Category",
  description: `Browse every category at ${SITE_NAME}.`,
  alternates: { canonical: absoluteUrl("/categories") },
  openGraph: {
    title: `Shop by Category | ${SITE_NAME}`,
    description: `Browse every category at ${SITE_NAME}.`,
    url: absoluteUrl("/categories"),
  },
}

export default async function CategoriesPage() {
  const categories = await prisma.category.findMany({
    where: { isActive: true },
    include: { _count: { select: { products: true } } },
    orderBy: { sortOrder: "asc" },
  })

  return (
    <div className="mx-auto max-w-7xl px-6 py-12">
      <h1
        className="text-3xl md:text-4xl text-foreground mb-10"
        style={{ fontFamily: "var(--font-display)" }}
      >
        Categories
      </h1>

      <div className="grid grid-cols-2 md:grid-cols-3 gap-px bg-border">
        {categories.map((category) => (
          <Link
            key={category.id}
            href={`/products?category=${category.slug}`}
            className="group bg-card p-8 hover:bg-muted transition-colors"
          >
            <p
              className="text-2xl text-foreground group-hover:text-muted-foreground transition-colors"
              style={{ fontFamily: "var(--font-display)" }}
            >
              {category.name}
            </p>
            <p className="mt-2 text-sm text-muted-foreground">
              {category._count.products} items →
            </p>
          </Link>
        ))}
      </div>
    </div>
  )
}