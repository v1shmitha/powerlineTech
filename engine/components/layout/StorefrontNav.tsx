"use client"

import Link from "next/link"
import Image from "next/image"
import { usePathname } from "next/navigation"
import { ShoppingCart, Search, Heart, User, Menu, X, Zap, Flame, ChevronDown, LayoutGrid } from "lucide-react"
import { shopHref } from "@/lib/shop-menu"
import { CategoryIcon } from "@/engine/components/category/CategoryIcon"
import type { ShopMenu } from "@/engine/api/shop-menu"
import { useStore } from "@/engine/hooks/useStore"
import { useCart } from "@/engine/hooks/useCart"
import { useState } from "react"

export default function StorefrontNav({ menu }: { menu: ShopMenu }) {
  const { conditions, categories } = menu
  const { name } = useStore()
  const { items } = useCart()
  const pathname = usePathname()
  const [menuOpen, setMenuOpen] = useState(false)

  const totalItems = items.reduce((sum, item) => sum + item.quantity, 0)

  const iconClass =
    "flex h-10 w-10 items-center justify-center rounded-lg text-muted-foreground transition-all hover:bg-white/5 hover:text-foreground"

  return (
    <header className="sticky top-0 z-50 bg-background">
      {/* Announcement bar */}
      <div className="border-b border-border bg-card text-muted-foreground">
        <div className="mx-auto flex min-h-8 max-w-7xl items-center justify-center gap-2 px-4 py-1.5 text-center text-xs font-medium sm:px-6">
          <Zap className="h-3.5 w-3.5 shrink-0 text-primary" />
          <span>Free island-wide delivery on orders above LKR 50,000</span>
          <span className="hidden sm:inline">·</span>
          <Link href="/collections/deals" className="hidden text-foreground underline underline-offset-2 hover:text-primary sm:inline">
            Shop this week&apos;s deals
          </Link>
        </div>
      </div>

      <div className="border-b border-border bg-background">
        {/* Main bar */}
        <div className="mx-auto flex h-16 max-w-7xl items-center gap-3 px-4 sm:gap-6 sm:px-6">
          <Link href="/" className="group flex min-w-0 items-center gap-2 sm:gap-2.5">
            <Image
              src="/logo.svg"
              alt=""
              width={55}
              height={32}
              priority
              unoptimized
              className="h-7 w-auto shrink-0 transition-transform duration-300 group-hover:scale-105 sm:h-8"
            />
            <span className="truncate text-base font-bold tracking-tight text-foreground sm:text-lg">{name}</span>
          </Link>

          <form action="/search" className="hidden flex-1 md:flex">
            <div className="flex w-full max-w-2xl overflow-hidden rounded-lg border border-border bg-card transition-all focus-within:border-primary focus-within:ring-2 focus-within:ring-primary/25">
              <Search className="ml-3 h-4 w-4 self-center text-muted-foreground" />
              <input
                type="search"
                name="q"
                placeholder="Search laptops, GPUs, monitors, model numbers…"
                className="flex-1 bg-transparent px-3 py-2.5 text-sm outline-none"
              />
              <button
                type="submit"
                className="bg-primary px-5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
              >
                Search
              </button>
            </div>
          </form>

          <div className="ml-auto flex shrink-0 items-center gap-0.5 sm:gap-1">
            <Link href="/search" className={`${iconClass} md:hidden`} aria-label="Search">
              <Search className="h-5 w-5" />
            </Link>
            {/* Account + wishlist live in the menu on phones to keep the bar on one line */}
            <Link href="/account" className={`${iconClass} hidden sm:flex`} aria-label="Account">
              <User className="h-5 w-5" />
            </Link>
            <Link href="/account/wishlist" className={`${iconClass} hidden sm:flex`} aria-label="Wishlist">
              <Heart className="h-5 w-5" />
            </Link>
            <Link href="/cart" className={`${iconClass} relative`} aria-label="Cart">
              <ShoppingCart className="h-5 w-5" />
              {totalItems > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-primary px-1 text-[10px] font-bold text-primary-foreground ring-2 ring-background">
                  {totalItems}
                </span>
              )}
            </Link>
            <button
              className={`${iconClass} lg:hidden`}
              onClick={() => setMenuOpen(!menuOpen)}
              aria-label="Menu"
            >
              {menuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Category bar: Brand New / Used menus */}
        <nav className="hidden border-t border-border lg:block">
          <div className="mx-auto flex h-11 max-w-7xl items-center gap-1 px-4">
            <Link
              href="/products"
              className={`px-3 py-2 text-sm font-medium transition-colors ${pathname === "/products" ? "text-foreground" : "text-muted-foreground hover:text-foreground"}`}
            >
              All products
            </Link>

            {conditions.map((condition) => (
              <div key={condition.value} className="group relative">
                <Link
                  href={shopHref(condition.value)}
                  className="flex items-center gap-1 px-3 py-2 text-sm font-semibold text-foreground transition-colors hover:text-primary group-focus-within:text-primary group-hover:text-primary"
                >
                  {condition.label}
                  <ChevronDown className="h-4 w-4 transition-transform duration-200 group-hover:rotate-180 group-focus-within:rotate-180" />
                </Link>

                {/* Dropdown */}
                <div className="invisible absolute left-0 top-full z-50 w-[34rem] translate-y-1 pt-2 opacity-0 transition-all duration-200 group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100 group-hover:visible group-hover:translate-y-0 group-hover:opacity-100">
                  <div className="rounded-lg border border-border bg-popover p-4 shadow-xl shadow-black/40">
                    <div className="mb-3 flex items-baseline justify-between border-b border-border pb-3">
                      <div>
                        <p className="text-sm font-semibold text-foreground">{condition.label}</p>
                        <p className="text-xs text-muted-foreground">{condition.description}</p>
                      </div>
                      <Link
                        href={shopHref(condition.value)}
                        className="flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
                      >
                        <LayoutGrid className="h-4 w-4" />
                        All
                      </Link>
                    </div>
                    <div className="grid grid-cols-2 gap-1">
                      {categories.map(({ name, slug, icon }) => (
                        <Link
                          key={slug}
                          href={shopHref(condition.value, slug)}
                          className="flex items-center gap-3 rounded-md px-3 py-2 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                        >
                          <CategoryIcon icon={icon} className="h-4 w-4 text-primary" />
                          {name}
                        </Link>
                      ))}
                    </div>
                  </div>
                </div>
              </div>
            ))}

            <span className="mx-2 h-5 w-px bg-border" />

            {categories.slice(0, 5).map(({ name, slug }) => (
              <Link
                key={slug}
                href={shopHref(undefined, slug)}
                className="group relative px-3 py-2 text-sm text-muted-foreground transition-colors hover:text-foreground"
              >
                {name}
                <span className="absolute inset-x-3 -bottom-px h-px origin-left scale-x-0 bg-primary transition-transform duration-300 group-hover:scale-x-100" />
              </Link>
            ))}

            <Link
              href="/collections/deals"
              className="ml-auto flex items-center gap-1.5 rounded-md px-3 py-1 text-sm font-semibold text-primary transition-colors hover:bg-muted"
            >
              <Flame className="h-4 w-4" />
              Hot Deals
            </Link>
          </div>
        </nav>

        {/* Mobile menu */}
        {menuOpen && (
          <div className="animate-fade-up max-h-[75vh] overflow-y-auto border-t border-border px-4 py-4 sm:px-6 lg:hidden">
            {/* Shortcuts hidden from the top bar on phones */}
            <div className="mb-3 grid grid-cols-2 gap-2 sm:hidden">
              <Link
                href="/account"
                onClick={() => setMenuOpen(false)}
                className="flex items-center justify-center gap-2 rounded-lg border border-border py-2.5 text-sm font-medium text-foreground"
              >
                <User className="h-4 w-4" /> Account
              </Link>
              <Link
                href="/account/wishlist"
                onClick={() => setMenuOpen(false)}
                className="flex items-center justify-center gap-2 rounded-lg border border-border py-2.5 text-sm font-medium text-foreground"
              >
                <Heart className="h-4 w-4" /> Wishlist
              </Link>
            </div>
            <Link
              href="/products"
              onClick={() => setMenuOpen(false)}
              className="block py-2 text-sm font-medium text-foreground"
            >
              All products
            </Link>
            {conditions.map((condition) => (
              <div key={condition.value} className="mt-3 border-t border-border pt-3">
                <Link
                  href={shopHref(condition.value)}
                  onClick={() => setMenuOpen(false)}
                  className="flex items-center justify-between gap-3 py-1.5"
                >
                  <span className="flex min-w-0 items-center gap-3">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-muted text-primary ring-1 ring-border">
                      <CategoryIcon icon={condition.icon} className="h-4 w-4" />
                    </span>
                    <span className="min-w-0">
                      <span className="block text-sm font-semibold text-foreground">{condition.label}</span>
                      <span className="block truncate text-xs text-muted-foreground">{condition.description}</span>
                    </span>
                  </span>
                  <span className="flex shrink-0 items-center gap-1 text-xs font-medium text-primary">
                    <LayoutGrid className="h-3.5 w-3.5" />
                    All
                  </span>
                </Link>
                <nav className="mt-2 grid grid-cols-2 gap-1">
                  {categories.map(({ name, slug, icon }) => (
                    <Link
                      key={slug}
                      href={shopHref(condition.value, slug)}
                      onClick={() => setMenuOpen(false)}
                      className="flex min-w-0 items-center gap-2.5 rounded-md px-2 py-2 text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                    >
                      <CategoryIcon icon={icon} className="h-4 w-4 shrink-0 text-primary" />
                      <span className="truncate">{name}</span>
                    </Link>
                  ))}
                </nav>
              </div>
            ))}
            <Link
              href="/collections/deals"
              onClick={() => setMenuOpen(false)}
              className="mt-3 flex items-center gap-1.5 border-t border-border pt-3 text-sm font-semibold text-primary"
            >
              <Flame className="h-4 w-4" /> Hot Deals
            </Link>
          </div>
        )}
      </div>
    </header>
  )
}
