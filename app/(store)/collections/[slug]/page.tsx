import { cache } from "react"
import type { Metadata } from "next"
import { prisma } from "@/engine/lib/prisma"
import Image from "next/image"
import Link from "next/link"
import { notFound } from "next/navigation"
import { absoluteUrl, truncate, SITE_NAME } from "@/engine/lib/seo"

// Memoised so generateMetadata and the page component share one query per request.
const getCollection = cache(async (slug: string) =>
  prisma.collection.findUnique({
    where: { slug },
    include: {
      products: {
        include: {
          product: {
            include: {
              images: { where: { isPrimary: true }, take: 1 },
              category: true,
              variants: { where: { isActive: true } },
            },
          },
        },
        orderBy: { sortOrder: "asc" },
      },
    },
  }),
)

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>
}): Promise<Metadata> {
  const { slug } = await params
  const collection = await getCollection(slug)

  if (!collection) {
    return { title: "Collection not found" }
  }

  const description = collection.description
    ? truncate(collection.description)
    : `Explore the ${collection.name} collection at ${SITE_NAME}.`
  const url = absoluteUrl(`/collections/${collection.slug}`)
  const image = collection.products.find((p) => p.product.images[0])?.product
    .images[0]

  return {
    title: collection.name,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      title: collection.name,
      description,
      url,
      images: image ? [{ url: image.url, alt: collection.name }] : undefined,
    },
    twitter: {
      card: "summary_large_image",
      title: collection.name,
      description,
      images: image ? [image.url] : undefined,
    },
  }
}

export default async function CollectionDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>
}) {
  const { slug } = await params

  const collection = await getCollection(slug)

  if (!collection) notFound()

  function formatLKR(amount: number) {
    return new Intl.NumberFormat("en-LK", {
      style: "currency",
      currency: "LKR",
      minimumFractionDigits: 0,
    }).format(amount)
  }

  return (
    <div className="mx-auto max-w-7xl px-6 py-12">
      <nav className="flex items-center gap-2 text-sm text-muted-foreground mb-8">
        <Link href="/" className="hover:text-foreground">Home</Link>
        <span>/</span>
        <Link href="/collections" className="hover:text-foreground">Collections</Link>
        <span>/</span>
        <span className="text-foreground">{collection.name}</span>
      </nav>

      <div className="flex items-baseline justify-between mb-10">
        <h1
          className="text-3xl md:text-4xl text-foreground"
          style={{ fontFamily: "var(--font-display)" }}
        >
          {collection.name}
        </h1>
        <p className="text-sm text-muted-foreground">
          {collection.products.length} items
        </p>
      </div>

      {collection.description && (
        <p className="text-sm text-muted-foreground mb-10 max-w-xl">
          {collection.description}
        </p>
      )}

      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
        {collection.products.map(({ product }) => {
          const image = product.images[0]
          const totalStock = product.variants.reduce(
            (sum, v) => sum + v.stock, 0
          )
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
                {totalStock === 0 && (
                  <div className="absolute top-3 left-3 rounded-sm bg-background px-2 py-1 text-xs text-muted-foreground">
                    Sold Out
                  </div>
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
    </div>
  )
}