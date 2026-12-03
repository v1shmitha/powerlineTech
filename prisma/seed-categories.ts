// Creates (or updates) the storefront categories used by the
// Brand New / Used menus. Safe to run more than once. Existing
// categories that are not in this list are left untouched.
//
//   pnpm seed:categories

import { config } from "dotenv"
config()

import { PrismaClient } from "@prisma/client"
import { PrismaPg } from "@prisma/adapter-pg"

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! })
const prisma = new PrismaClient({ adapter })

const CATEGORIES = [
  { name: "Full PC Deals", slug: "full-pc-deals" },
  { name: "Towers", slug: "towers" },
  { name: "Monitors", slug: "monitors" },
  { name: "Power Supply", slug: "power-supply" },
  { name: "Graphic Cards", slug: "graphic-cards" },
  { name: "Mouse & Keyboard", slug: "mouse-keyboard" },
  { name: "Cables", slug: "cables" },
  { name: "Accessories", slug: "accessories" },
]

async function main() {
  for (const [i, c] of CATEGORIES.entries()) {
    await prisma.category.upsert({
      where: { slug: c.slug },
      update: { name: c.name, sortOrder: i + 1, isActive: true },
      create: { name: c.name, slug: c.slug, sortOrder: i + 1, isActive: true },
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
