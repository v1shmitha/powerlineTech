// Storefront menu data: conditions from the store config, categories from the
// database. Not a server action on purpose ("use server" would expose it as
// an endpoint); call it from server components only.

import { unstable_cache } from "next/cache"
import { prisma } from "@/engine/lib/prisma"
import { storeConfig } from "@/engine/lib/config"

export const SHOP_MENU_TAG = "shop-menu"

export type ShopMenuCondition = {
  value: string
  label: string
  description: string
  icon: string
}

export type ShopMenuCategory = {
  name: string
  slug: string
  icon: string | null
}

export type ShopMenu = {
  conditions: ShopMenuCondition[]
  categories: ShopMenuCategory[]
}

const getMenuCategories = unstable_cache(
  async (): Promise<ShopMenuCategory[]> =>
    prisma.category.findMany({
      where: { isActive: true },
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: { name: true, slug: true, icon: true },
    }),
  ["shop-menu-categories"],
  // The tag is expired by the category admin actions; the 1-hour fallback
  // covers changes made outside the app (seed scripts, SQL).
  { tags: [SHOP_MENU_TAG], revalidate: 3600 },
)

export function getShopConditions(): ShopMenuCondition[] {
  return storeConfig.conditions.map((c) => ({ ...c }))
}

export async function getShopMenu(): Promise<ShopMenu> {
  return {
    conditions: getShopConditions(),
    categories: await getMenuCategories(),
  }
}
