import { prisma } from "@/engine/lib/prisma"
import Image from "next/image"
import Link from "next/link"
import { redirect } from "next/navigation"
import type { Metadata } from "next"
import { absoluteUrl } from "@/engine/lib/seo"
import {
  ArrowRight,
  ShieldCheck,
  Truck,
  BadgeCheck,
  CreditCard,
  Headphones,
  Sparkles,
  Flame,
  Star,
  Zap,
} from "lucide-react"
import { shopHref } from "@/lib/shop-menu"
import { getShopMenu } from "@/engine/api/shop-menu"
import { CategoryIcon } from "@/engine/components/category/CategoryIcon"

// Title/description/OG fall through from the root layout; only the canonical is
// set here so `?code=` auth redirects don't create duplicate homepage URLs.
export const metadata: Metadata = {
  alternates: { canonical: absoluteUrl("/") },
}

function SectionHeader({
  eyebrow,
  title,
  highlight,
  href,
  linkLabel,
}: {
  eyebrow: string
  title: string
  highlight: string
  href: string
  linkLabel: string
}) {
  return (
    <div className="mb-8 flex items-end justify-between gap-4">
      <div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-0.5 text-xs font-semibold text-primary">
          <Sparkles className="h-3 w-3" />
          {eyebrow}
        </span>
        <h2 className="mt-3 text-3xl font-bold tracking-tight text-foreground md:text-4xl">
          {title} <span className="text-gradient">{highlight}</span>
        </h2>
      </div>
      <Link
        href={href}
        className="group hidden items-center gap-1 text-sm font-medium text-muted-foreground transition-colors hover:text-primary sm:flex"
      >
        {linkLabel}
        <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
      </Link>
    </div>
  )
}

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string }>
}) {
  const { code } = await searchParams

  // Supabase auth emails (password recovery, etc.) redirect to the
  // project's Site URL with `?code=` if the real redirectTo isn't in the
  // Redirect URLs allow-list yet. Recover gracefully instead of dropping it.
  if (code) {
    redirect(`/auth/callback?code=${code}&next=/reset-password`)
  }

  const [menu, featuredProducts, collections] = await Promise.all([
    getShopMenu(),
    prisma.product.findMany({
      where: { isFeatured: true, isActive: true },
      include: {
        images: { where: { isPrimary: true }, take: 1 },
        category: true,
      },
      orderBy: { createdAt: "desc" },
      take: 4,
    }),
    prisma.collection.findMany({
      where: { isActive: true },
      include: {
        products: {
          take: 1,
          include: {
            product: {
              include: {
                images: { where: { isPrimary: true }, take: 1 },
              },
            },
          },
        },
      },
      orderBy: { sortOrder: "asc" },
      take: 2,
    }),
  ])

  function formatLKR(amount: number) {
    return new Intl.NumberFormat("en-LK", {
      style: "currency",
      currency: "LKR",
      minimumFractionDigits: 0,
    }).format(amount)
  }

  // Dedicated hero banner image — deliberately not tied to any single
  // product (previously showed whichever item happened to be first in
  // "featured products", which meant the hero changed unpredictably).
  const HERO_IMAGE_URL =
    "https://images.unsplash.com/photo-1593642632559-0c6d3fc62b89?w=1920&q=80"

  const perks = [
    { icon: Truck, text: "Free delivery over LKR 50,000" },
    { icon: ShieldCheck, text: "Genuine warranty on every product" },
    { icon: CreditCard, text: "Pay by card, COD or KOKO" },
    { icon: Headphones, text: "Expert advice before you buy" },
    { icon: BadgeCheck, text: "Authentic products from trusted brands" },
    { icon: Zap, text: "Fast dispatch across Sri Lanka" },
  ]

  return (
    <div className="overflow-x-hidden">

      {/* Hero */}
      <section className="relative overflow-hidden border-b border-border">
        <div className="absolute inset-0 bg-tech-grid [mask-image:radial-gradient(ellipse_at_center,black_25%,transparent_75%)]" />
        <div className="absolute inset-0 bg-glow" />

        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-6 py-16 md:py-24 lg:grid-cols-2">
          <div>
            <span className="animate-fade-up inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
              <span className="h-2 w-2 rounded-full bg-primary" />
              New season tech just landed
            </span>
            <h1 className="animate-fade-up anim-delay-100 mt-6 text-5xl font-bold leading-[1.02] tracking-tight text-foreground md:text-7xl">
              Power Your <span className="text-gradient">World.</span>
            </h1>
            <p className="animate-fade-up anim-delay-200 mt-5 max-w-md text-base leading-relaxed text-muted-foreground md:text-lg">
              Next-gen laptops, beastly desktops and pro-grade components. Built to perform,
              priced to impress and delivered to your door anywhere in Sri Lanka.
            </p>
            <div className="animate-fade-up anim-delay-300 mt-8 flex flex-wrap items-center gap-3">
              <Link
                href="/products"
                className="shine glow-primary group inline-flex items-center gap-2 rounded-lg bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition-all hover:bg-primary/90"
              >
                Shop Now
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              </Link>
              <Link
                href="/collections/deals"
                className="glass-card inline-flex items-center gap-2 rounded-lg border border-border px-6 py-3 text-sm font-semibold text-foreground transition-all hover:border-primary/60 hover:text-primary"
              >
                <Flame className="h-4 w-4" />
                Explore Deals
              </Link>
            </div>
            <div className="animate-fade-up anim-delay-400 mt-10 flex flex-wrap gap-x-8 gap-y-3 text-sm text-muted-foreground">
              <span className="flex items-center gap-2"><ShieldCheck className="h-4 w-4 text-primary" /> Genuine warranty</span>
              <span className="flex items-center gap-2"><Truck className="h-4 w-4 text-primary" /> Fast delivery</span>
              <span className="flex items-center gap-2"><BadgeCheck className="h-4 w-4 text-primary" /> Trusted brands</span>
            </div>
          </div>

          <div className="animate-fade-up anim-delay-200 relative">
            <div className="relative">
              <div className="relative aspect-[4/3] overflow-hidden rounded-2xl border border-border bg-card shadow-2xl">
                <Image
                  src={HERO_IMAGE_URL}
                  alt="High-performance computers and electronics"
                  fill
                  sizes="(max-width: 1024px) 100vw, 50vw"
                  className="object-cover"
                  priority
                />
                <div className="absolute inset-0 bg-gradient-to-t from-background/80 via-transparent to-transparent" />
                <span className="glass-card absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full border border-white/15 px-3 py-1 text-xs font-semibold text-foreground">
                  <Star className="h-3.5 w-3.5 fill-highlight text-highlight" />
                  Top picks this week
                </span>
                <div className="glass-card absolute bottom-4 left-4 right-4 flex items-center justify-between rounded-xl border border-white/10 px-4 py-3">
                  <div>
                    <p className="text-xs text-muted-foreground">Latest arrivals</p>
                    <p className="text-sm font-semibold text-foreground">Built for work and play</p>
                  </div>
                  <Link
                    href="/collections/new-arrivals"
                    className="glow-primary flex h-10 w-10 items-center justify-center rounded-lg bg-primary text-primary-foreground transition-colors hover:bg-primary/90"
                    aria-label="Shop new arrivals"
                  >
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Perks marquee */}
      <section className="relative overflow-hidden border-b border-border bg-card/40 py-4 [mask-image:linear-gradient(to_right,transparent,black_10%,black_90%,transparent)]">
        <div className="animate-marquee flex w-max gap-12">
          {[...perks, ...perks].map(({ icon: Icon, text }, i) => (
            <span key={i} className="flex shrink-0 items-center gap-2 text-sm font-medium text-muted-foreground">
              <Icon className="h-4 w-4 text-primary" />
              {text}
            </span>
          ))}
        </div>
      </section>

      {/* Brand New / Used */}
      <section className="mx-auto max-w-7xl px-6 pt-16">
        <SectionHeader eyebrow="Browse" title="Shop by" highlight="condition" href="/products" linkLabel="All products" />
        <div className="grid gap-5 lg:grid-cols-2">
          {menu.conditions.map((condition) => {
            return (
              <div
                key={condition.value}
                className="rounded-xl border border-border bg-card p-5 md:p-6"
              >
                <div className="mb-5 flex items-start justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <span className="flex h-11 w-11 items-center justify-center rounded-lg bg-muted text-primary ring-1 ring-border">
                      <CategoryIcon icon={condition.icon} className="h-5 w-5" />
                    </span>
                    <div>
                      <h3 className="text-xl font-bold text-foreground">{condition.label}</h3>
                      <p className="text-sm text-muted-foreground">{condition.description}</p>
                    </div>
                  </div>
                  <Link
                    href={shopHref(condition.value)}
                    className="group flex shrink-0 items-center gap-1 rounded-md bg-primary px-3 py-1.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
                  >
                    All
                    <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
                  </Link>
                </div>
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                  {menu.categories.map(({ name, slug, icon }) => (
                    <Link
                      key={slug}
                      href={shopHref(condition.value, slug)}
                      className="card-hover group flex flex-col items-center gap-2 rounded-lg border border-border bg-background/40 px-2 py-4 text-center"
                    >
                      <CategoryIcon icon={icon} className="h-6 w-6 text-muted-foreground transition-colors group-hover:text-primary" strokeWidth={1.75} />
                      <span className="text-xs font-medium text-foreground sm:text-sm">{name}</span>
                    </Link>
                  ))}
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* Featured Products (hidden when nothing is marked featured) */}
      {featuredProducts.length > 0 && (
      <section className="mx-auto max-w-7xl px-6 pt-16">
        <SectionHeader eyebrow="Hand-picked" title="Featured" highlight="products" href="/products" linkLabel="View all" />
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4 md:gap-5">
          {featuredProducts.map((product, i) => {
            const image = product.images[0]
            return (
              <Link
                key={product.id}
                href={`/products/${product.slug}`}
                className="card-hover group flex flex-col overflow-hidden rounded-xl border border-border bg-card"
              >
                <div className="relative aspect-square overflow-hidden bg-muted">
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
                  <div className="absolute inset-0 bg-gradient-to-t from-background/60 via-transparent to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
                  <span className="glass-card absolute left-3 top-3 inline-flex items-center gap-1 rounded-full border border-white/10 px-2.5 py-1 text-[11px] font-semibold text-primary">
                    {i === 0 ? <><Flame className="h-3 w-3" /> Best seller</> : <><Star className="h-3 w-3 fill-highlight text-highlight" /> Featured</>}
                  </span>
                </div>
                <div className="flex flex-1 flex-col gap-1 p-4">
                  <p className="text-xs font-medium text-muted-foreground">{product.category.name}</p>
                  <p className="line-clamp-2 text-sm font-medium text-foreground transition-colors group-hover:text-primary">
                    {product.name}
                  </p>
                  <div className="mt-auto flex items-center justify-between pt-3">
                    <p className="font-mono text-lg font-semibold text-foreground">
                      {formatLKR(Number(product.basePrice))}
                    </p>
                    <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary/10 text-primary opacity-0 transition-all duration-300 group-hover:translate-x-0 group-hover:opacity-100 -translate-x-2">
                      <ArrowRight className="h-4 w-4" />
                    </span>
                  </div>
                </div>
              </Link>
            )
          })}
        </div>
      </section>
      )}

      {/* Collections */}
      {collections.length > 0 && (
        <section className="mx-auto max-w-7xl px-6 pt-16">
          <SectionHeader eyebrow="Curated" title="Shop the" highlight="collections" href="/collections" linkLabel="View all" />
          <div className="grid gap-5 md:grid-cols-2">
            {collections.map((collection) => {
              const image =
                collection.products[0]?.product?.images[0]?.url ?? null
              return (
                <Link
                  key={collection.id}
                  href={`/collections/${collection.slug}`}
                  className="card-hover group relative block aspect-[16/9] overflow-hidden rounded-2xl border border-border bg-card"
                >
                  {image ? (
                    <Image
                      src={image}
                      alt={collection.name}
                      fill
                      sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 620px"
                      className="object-cover opacity-80 transition-all duration-700 group-hover:scale-105 group-hover:opacity-100"
                    />
                  ) : (
                    <div className="absolute inset-0 bg-glow" />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-background via-background/60 to-transparent" />
                  <div className="glass-card absolute bottom-5 left-5 right-5 flex items-center justify-between rounded-xl border border-white/10 px-5 py-4">
                    <div>
                      <p className="text-xl font-bold text-foreground md:text-2xl">{collection.name}</p>
                      <p className="mt-0.5 text-sm text-muted-foreground">Explore the collection</p>
                    </div>
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-primary text-primary-foreground transition-transform duration-300 group-hover:translate-x-0.5">
                      <ArrowRight className="h-4 w-4" />
                    </span>
                  </div>
                </Link>
              )
            })}
          </div>
        </section>
      )}

      {/* Shipping banner */}
      <section className="mx-auto max-w-7xl px-6 pt-16">
        <div className="relative overflow-hidden rounded-3xl border border-border bg-card px-6 py-16 text-center md:py-20">
          <div className="absolute inset-0 bg-tech-grid opacity-50" />
          <div className="absolute inset-0 bg-glow" />
          <div className="relative">
            <span className="inline-flex items-center gap-2 rounded-full border border-primary/30 bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
              <Truck className="h-3.5 w-3.5" />
              Complimentary delivery
            </span>
            <h2 className="mx-auto mt-5 max-w-2xl text-4xl font-bold tracking-tight text-foreground md:text-5xl">
              Free shipping on orders above <span className="text-gradient">LKR 50,000</span>
            </h2>
            <p className="mx-auto mt-4 max-w-md text-muted-foreground">
              Upgrade your setup today. We&apos;ll handle the rest, packed safely and delivered fast.
            </p>
            <Link
              href="/products"
              className="shine glow-primary group mt-8 inline-flex items-center gap-2 rounded-lg bg-primary px-7 py-3 text-sm font-semibold text-primary-foreground transition-all hover:bg-primary/90"
            >
              Browse all products
              <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
            </Link>
          </div>
        </div>
      </section>

    </div>
  )
}
