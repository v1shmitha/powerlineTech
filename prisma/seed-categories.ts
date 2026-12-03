// Creates (or updates) the storefront categories used by the
// Brand New / Used menus. Safe to run more than once. Existing
// categories that are not in this list are left untouched.
// Icons are names from lib/category-icons.ts. The storefront menu is cached
// for up to 1 hour, so restart the dev server to see changes immediately.
//
//   pnpm seed:categories

import { config } from "dotenv"
config()

import { PrismaClient } from "@prisma/client"
import { PrismaPg } from "@prisma/adapter-pg"

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! })
const prisma = new PrismaClient({ adapter })

const CATEGORIES = [
  { name: "Full PC Deals", slug: "full-pc-deals", icon: "Package" },
  { name: "Towers", slug: "towers", icon: "PcCase" },
  { name: "Monitors", slug: "monitors", icon: "Monitor" },
  { name: "Power Supply", slug: "power-supply", icon: "PlugZap" },
  { name: "Graphic Cards", slug: "graphic-cards", icon: "Gpu" },
  { name: "Mouse & Keyboard", slug: "mouse-keyboard", icon: "Keyboard" },
  { name: "Cables", slug: "cables", icon: "Cable" },
  { name: "Accessories", slug: "accessories", icon: "Headphones" },
]

async function main() {
  for (const [i, c] of CATEGORIES.entries()) {
    await prisma.category.upsert({
      where: { slug: c.slug },
      update: { name: c.name, icon: c.icon, sortOrder: i + 1, isActive: true },
      create: { name: c.name, slug: c.slug, icon: c.icon, sortOrder: i + 1, isActive: true },
    })
    console.log(`✓ ${c.name}`)
  }
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
