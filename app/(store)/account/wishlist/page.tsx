import { prisma } from "@/engine/lib/prisma"
import { createClient } from "@/engine/lib/supabase/server"
import Image from "next/image"
import Link from "next/link"
import { redirect } from "next/navigation"
import { WishlistButton } from "@/engine/components/product/WishlistButton"

export default async function WishlistPage() {
  const supabase = await createClient()
  const { data } = await supabase.auth.getUser()

  if (!data.user) redirect("/login")

  const wishlistItems = await prisma.wishlistItem.findMany({
    where: { customerId: data.user.id },
    include: {
      product: {
        include: {
          images: { where: { isPrimary: true }, take: 1 },
          category: true,
          variants: { where: { isActive: true } },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  })

  function formatLKR(amount: number) {
    return new Intl.NumberFormat("en-LK", {
      style: "currency",
      currency: "LKR",
      minimumFractionDigits: 0,
    }).format(amount)
  }

  return (
    <div className="mx-auto max-w-7xl px-6 py-12">
      <h1
        className="text-3xl md:text-4xl text-foreground mb-10"
        style={{ fontFamily: "var(--font-display)" }}
      >
        Wishlist
      </h1>

      {wishlistItems.length === 0 ? (
        <div className="py-20 text-center">
          <p className="text-muted-foreground text-sm">Your wishlist is empty.</p>
          <Link
            href="/products"
            className="mt-6 inline-block bg-primary text-primary-foreground px-6 py-3 text-sm font-semibold hover:bg-primary/85 transition-colors rounded-lg"
          >
            Browse Products
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
          {wishlistItems.map(({ product }) => {
            const image = product.images[0]
            const totalStock = product.variants.reduce(
              (sum, v) => sum + v.stock,
              0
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
                  <WishlistButton
                    productId={product.id}
                    initialWishlisted={true}
                  />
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
    </div>
  )
}