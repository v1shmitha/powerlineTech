// Resets the old product listings so only the Brand New / Used storefront
// categories (lib/shop-menu.ts, prisma/seed-categories.ts) remain.
//
//   pnpm reset:listings counts            row counts of every table (read-only)
//   pnpm reset:listings backup            write JSON backup to backups/ (read-only)
//   pnpm reset:listings plan              show what would change (read-only)
//   pnpm reset:listings apply --yes       run the reset in ONE transaction
//   pnpm reset:listings storage-list <backupDir>          list Storage files of deleted products
//   pnpm reset:listings storage-delete <backupDir> --yes  remove those Storage files
//
// Rules:
//  - "Old" product = product whose category is not one of the 8 storefront categories.
//  - Old product referenced by any order item  -> isActive = false (kept for order history).
//  - Other old products                        -> deleted with variants, images,
//                                                 wishlist entries and collection links.
//  - Old category with products/children left  -> isActive = false, else deleted.
//  - Customers, orders, coupons and settings are never touched.

import { config } from "dotenv"
config()

import { mkdirSync, writeFileSync, readFileSync, existsSync } from "node:fs"
import { join } from "node:path"
import { PrismaClient, Prisma } from "@prisma/client"
import { PrismaPg } from "@prisma/adapter-pg"

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL! })
const prisma = new PrismaClient({ adapter })

const NEW_CATEGORY_SLUGS = [
  "full-pc-deals",
  "towers",
  "monitors",
  "power-supply",
  "graphic-cards",
  "mouse-keyboard",
  "cables",
  "accessories",
]

const BUCKET = "product-images"

type Db = PrismaClient | Prisma.TransactionClient

// ─── counts ──────────────────────────────────────────────

async function counts(db: Db = prisma) {
  const rows = {
    categories: await db.category.count(),
    products: await db.product.count(),
    product_variants: await db.productVariant.count(),
    images: await db.image.count(),
    collections: await db.collection.count(),
    product_collections: await db.productCollection.count(),
    wishlist_items: await db.wishlistItem.count(),
    order_items: await db.orderItem.count(),
    orders: await db.order.count(),
    payments: await db.payment.count(),
    customers: await db.customer.count(),
    addresses: await db.address.count(),
    coupons: await db.coupon.count(),
    store_settings: await db.storeSetting.count(),
  }
  console.table(rows)
  return rows
}

// ─── backup ──────────────────────────────────────────────

async function backup() {
  const stamp = new Date().toISOString().replace(/[:.]/g, "-")
  const dir = join(process.cwd(), "backups", `listings-${stamp}`)
  mkdirSync(dir, { recursive: true })

  const data: Record<string, unknown[]> = {
    products: await prisma.product.findMany(),
    product_variants: await prisma.productVariant.findMany(),
    images: await prisma.image.findMany(),
    categories: await prisma.category.findMany(),
    collections: await prisma.collection.findMany(),
    product_collections: await prisma.productCollection.findMany(),
    wishlist_items: await prisma.wishlistItem.findMany(),
  }

  for (const [name, rows] of Object.entries(data)) {
    const file = join(dir, `${name}.json`)
    writeFileSync(file, JSON.stringify(rows, null, 2))
    const check = JSON.parse(readFileSync(file, "utf8")) as unknown[]
    if (check.length !== rows.length) throw new Error(`Backup check failed for ${file}`)
    console.log(`✓ ${name}.json  ${rows.length} rows`)
  }
  console.log(`\nBackup written to ${dir}`)
}

// ─── plan ────────────────────────────────────────────────

async function buildPlan(db: Db = prisma) {
  const categories = await db.category.findMany({
    include: { _count: { select: { products: true } } },
  })
  const newCats = categories.filter((c) => NEW_CATEGORY_SLUGS.includes(c.slug))
  const oldCats = categories.filter((c) => !NEW_CATEGORY_SLUGS.includes(c.slug))
  const oldCatIds = oldCats.map((c) => c.id)

  const oldProducts = await db.product.findMany({
    where: { categoryId: { in: oldCatIds } },
    select: {
      id: true,
      name: true,
      slug: true,
      categoryId: true,
      isActive: true,
      images: { select: { url: true } },
      _count: { select: { variants: true, images: true, wishlistItems: true, collections: true } },
      variants: { select: { _count: { select: { orderItems: true } } } },
    },
    orderBy: { name: "asc" },
  })

  const inOrders = (p: (typeof oldProducts)[number]) =>
    p.variants.some((v) => v._count.orderItems > 0)

  const deactivateProducts = oldProducts.filter(inOrders)
  const deleteProducts = oldProducts.filter((p) => !inOrders(p))

  // Categories: products left after the reset = products already in that category
  // minus the ones deleted. A category with child categories that stay is kept too.
  const deletedPerCat = new Map<string, number>()
  for (const p of deleteProducts) deletedPerCat.set(p.categoryId, (deletedPerCat.get(p.categoryId) ?? 0) + 1)

  const remaining = (c: (typeof categories)[number]) => c._count.products - (deletedPerCat.get(c.id) ?? 0)

  // Resolve deletability iteratively so a parent is only deleted when all its children go.
  const deleteCatIds = new Set<string>()
  let changed = true
  while (changed) {
    changed = false
    for (const c of oldCats) {
      if (deleteCatIds.has(c.id) || remaining(c) > 0) continue
      const children = categories.filter((x) => x.parentId === c.id)
      if (children.every((ch) => deleteCatIds.has(ch.id))) {
        deleteCatIds.add(c.id)
        changed = true
      }
    }
  }
  const deleteCats = oldCats.filter((c) => deleteCatIds.has(c.id))
  const deactivateCats = oldCats.filter((c) => !deleteCatIds.has(c.id))

  // Children must be deleted before their parent.
  const depth = (id: string | null): number => {
    const c = categories.find((x) => x.id === id)
    return c ? 1 + depth(c.parentId) : 0
  }
  deleteCats.sort((a, b) => depth(b.id) - depth(a.id))

  const productsInNewCats = await db.product.count({ where: { categoryId: { in: newCats.map((c) => c.id) } } })

  return { newCats, oldCats, deactivateProducts, deleteProducts, deleteCats, deactivateCats, productsInNewCats }
}

type Plan = Awaited<ReturnType<typeof buildPlan>>

function printPlan(plan: Plan) {
  const sum = (key: "variants" | "images" | "wishlistItems" | "collections") =>
    plan.deleteProducts.reduce((n, p) => n + p._count[key], 0)

  console.log(`\nNew storefront categories present: ${plan.newCats.length}/8 (${plan.newCats.map((c) => c.slug).join(", ") || "none"})`)
  console.log(`Products already in new categories (kept as is): ${plan.productsInNewCats}`)

  console.log(`\nDEACTIVATE ${plan.deactivateProducts.length} old product(s) that appear in past orders (isActive = false):`)
  for (const p of plan.deactivateProducts) console.log(`  - ${p.name} (${p.slug})`)

  console.log(`\nDELETE ${plan.deleteProducts.length} old product(s):`)
  for (const p of plan.deleteProducts) console.log(`  - ${p.name} (${p.slug})`)
  console.log(
    `  cascades: ${sum("variants")} variants, ${sum("images")} images, ` +
      `${sum("wishlistItems")} wishlist items, ${sum("collections")} collection links`,
  )

  console.log(`\nDELETE ${plan.deleteCats.length} old categor(y/ies): ${plan.deleteCats.map((c) => c.name).join(", ") || "none"}`)
  console.log(`DEACTIVATE ${plan.deactivateCats.length} old categor(y/ies) that still hold products: ${plan.deactivateCats.map((c) => c.name).join(", ") || "none"}`)
  console.log(`\nCollections themselves are kept (only links to deleted products go).`)
  console.log(`Customers, orders, payments, coupons and settings are not touched.`)
}

// ─── apply ───────────────────────────────────────────────

async function apply() {
  if (!process.argv.includes("--yes")) {
    console.error("Refusing to run without --yes. Run `plan` first.")
    process.exit(1)
  }

  const result = await prisma.$transaction(
    async (tx) => {
      const plan = await buildPlan(tx)
      printPlan(plan)

      const deleteIds = plan.deleteProducts.map((p) => p.id)
      const deactivateIds = plan.deactivateProducts.map((p) => p.id)

      // Explicit deletes (the schema also cascades these, but be explicit).
      const wishlist = await tx.wishlistItem.deleteMany({ where: { productId: { in: deleteIds } } })
      const links = await tx.productCollection.deleteMany({ where: { productId: { in: deleteIds } } })
      const images = await tx.image.deleteMany({ where: { productId: { in: deleteIds } } })
      const variants = await tx.productVariant.deleteMany({ where: { productId: { in: deleteIds } } })
      const products = await tx.product.deleteMany({ where: { id: { in: deleteIds } } })
      const deactivated = await tx.product.updateMany({
        where: { id: { in: deactivateIds } },
        data: { isActive: false },
      })

      for (const c of plan.deleteCats) await tx.category.delete({ where: { id: c.id } })
      const catsOff = await tx.category.updateMany({
        where: { id: { in: plan.deactivateCats.map((c) => c.id) } },
        data: { isActive: false },
      })

      return {
        plan,
        changes: {
          wishlist_items_deleted: wishlist.count,
          product_collections_deleted: links.count,
          images_deleted: images.count,
          variants_deleted: variants.count,
          products_deleted: products.count,
          products_deactivated: deactivated.count,
          categories_deleted: plan.deleteCats.length,
          categories_deactivated: catsOff.count,
        },
      }
    },
    { timeout: 120_000, maxWait: 20_000 },
  )

  console.log("\nTransaction committed:")
  console.table(result.changes)

  // Record which Storage files belonged to deleted products (for the storage step).
  const dir = join(process.cwd(), "backups", `reset-${new Date().toISOString().replace(/[:.]/g, "-")}`)
  mkdirSync(dir, { recursive: true })
  const urls = result.plan.deleteProducts.flatMap((p) => p.images.map((i) => i.url))
  writeFileSync(join(dir, "deleted-image-urls.json"), JSON.stringify(urls, null, 2))
  console.log(`\nImage URLs of deleted products saved to ${join(dir, "deleted-image-urls.json")}`)
}

// ─── storage ─────────────────────────────────────────────

function storageFiles(dir: string) {
  const file = join(dir, "deleted-image-urls.json")
  if (!existsSync(file)) throw new Error(`Not found: ${file}`)
  const urls = JSON.parse(readFileSync(file, "utf8")) as string[]
  const marker = `/storage/v1/object/public/${BUCKET}/`
  const inBucket = urls.filter((u) => u.includes(marker)).map((u) => decodeURIComponent(u.split(marker)[1]))
  const external = urls.filter((u) => !u.includes(marker))
  return { inBucket, external }
}

async function storageList(dir: string) {
  const { inBucket, external } = storageFiles(dir)
  console.log(`${inBucket.length} file(s) in Supabase Storage bucket "${BUCKET}":`)
  for (const f of inBucket) console.log(`  - ${f}`)
  console.log(`\n${external.length} image URL(s) not in Supabase Storage (nothing to remove):`)
  for (const u of external) console.log(`  - ${u}`)
}

async function storageDelete(dir: string) {
  if (!process.argv.includes("--yes")) {
    console.error("Refusing to remove files without --yes.")
    process.exit(1)
  }
  const { inBucket } = storageFiles(dir)
  if (inBucket.length === 0) return console.log("Nothing to remove.")
  const { createClient } = await import("@supabase/supabase-js")
  const supabase = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
  const { data, error } = await supabase.storage.from(BUCKET).remove(inBucket)
  if (error) throw error
  console.log(`Removed ${data?.length ?? 0} file(s) from "${BUCKET}".`)
}

// ─── main ────────────────────────────────────────────────

async function main() {
  const [cmd, arg] = process.argv.slice(2)
  switch (cmd) {
    case "counts":
      return void (await counts())
    case "backup":
      return backup()
    case "plan":
      return printPlan(await buildPlan())
    case "apply":
      await apply()
      return void (await counts())
    case "storage-list":
      return storageList(arg)
    case "storage-delete":
      return storageDelete(arg)
    default:
      console.log("Usage: pnpm reset:listings <counts|backup|plan|apply --yes|storage-list <dir>|storage-delete <dir> --yes>")
  }
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => prisma.$disconnect())
