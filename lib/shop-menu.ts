// Storefront menu structure: two main sections (by variant condition),
// each listing the same set of product categories.
//
// Condition values must match ProductVariant.attributes.condition exactly.
// Category slugs must match the categories created in Admin → Categories
// (or by `pnpm seed:categories`).

import {
  Package,
  PcCase,
  Monitor,
  PlugZap,
  Gpu,
  Keyboard,
  Cable,
  Headphones,
  type LucideIcon,
} from "lucide-react"

export const SHOP_CONDITIONS = [
  { label: "Brand New", value: "Brand New", blurb: "Sealed, unused stock with full warranty" },
  { label: "Used", value: "Used", blurb: "Tested, pre-owned gear at lower prices" },
] as const

export type ShopCondition = (typeof SHOP_CONDITIONS)[number]["value"]

export const SHOP_CATEGORIES: { name: string; slug: string; icon: LucideIcon }[] = [
  { name: "Full PC Deals", slug: "full-pc-deals", icon: Package },
  { name: "Towers", slug: "towers", icon: PcCase },
  { name: "Monitors", slug: "monitors", icon: Monitor },
  { name: "Power Supply", slug: "power-supply", icon: PlugZap },
  { name: "Graphic Cards", slug: "graphic-cards", icon: Gpu },
  { name: "Mouse & Keyboard", slug: "mouse-keyboard", icon: Keyboard },
  { name: "Cables", slug: "cables", icon: Cable },
  { name: "Accessories", slug: "accessories", icon: Headphones },
]

/** Link to the product listing for a condition, optionally narrowed to a category. */
export function shopHref(condition?: string, categorySlug?: string) {
  const params = new URLSearchParams()
  if (condition) params.set("condition", condition)
  if (categorySlug) params.set("category", categorySlug)
  const qs = params.toString()
  return qs ? `/products?${qs}` : "/products"
}
