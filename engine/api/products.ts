"use server"

import { Prisma } from "@prisma/client"
import { prisma } from "@/engine/lib/prisma"
import { storeConfig } from "@/engine/lib/config"
import { isAdmin, requireAdmin } from "@/lib/admin-auth"
import { EXTRA_FIELDS } from "@/lib/product-fields"
import { redirect } from "next/navigation"
import { revalidatePath } from "next/cache"

function slugify(text: string) {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "")
}

const PRICE_PATTERN = /^\d+(\.\d{1,2})?$/

/**
 * Reads the product form. Extra fields come from
 * storeConfig.productFields.extraFields (inputs named `meta_<key>`) and are
 * merged into the existing metadata, so keys the form doesn't manage (e.g.
 * gender, or fields from a previous store config) survive an edit.
 */
function parseProductForm(formData: FormData, existingMetadata: unknown = {}) {
  const name = String(formData.get("name") ?? "").trim()
  const description = String(formData.get("description") ?? "")
  const categoryId = String(formData.get("categoryId") ?? "")
  const basePriceRaw = String(formData.get("basePrice") ?? "").trim()

  // The forms validate these client-side, so reaching here means a
  // hand-crafted request; failing loudly is fine.
  if (!name) throw new Error("Product name is required.")
  if (!categoryId) throw new Error("Category is required.")
  if (!PRICE_PATTERN.test(basePriceRaw)) throw new Error("Invalid base price.")

  const metadata: Record<string, Prisma.JsonValue> =
    existingMetadata && typeof existingMetadata === "object" && !Array.isArray(existingMetadata)
      ? { ...(existingMetadata as Record<string, Prisma.JsonValue>) }
      : {}

  for (const key of EXTRA_FIELDS) {
    const value = String(formData.get(`meta_${key}`) ?? "").trim()
    if (value) metadata[key] = value
    else delete metadata[key]
  }

  return {
    name,
    slug: slugify(name),
    description,
    categoryId,
    basePrice: new Prisma.Decimal(basePriceRaw),
    isActive: formData.get("isActive") === "on",
    isFeatured: formData.get("isFeatured") === "on",
    metadata: metadata as Prisma.InputJsonObject,
  }
}

/**
 * Product cards, search, wishlist and price sorting read Product.basePrice,
 * while customers pay the variant price. Keep basePrice equal to the lowest
 * active variant price so they always agree. Products without active
 * variants keep the basePrice typed in the product form.
 */
async function syncBasePrice(productId: string) {
  const { _min } = await prisma.productVariant.aggregate({
    where: { productId, isActive: true },
    _min: { price: true },
  })
  if (_min.price !== null) {
    await prisma.product.update({ where: { id: productId }, data: { basePrice: _min.price } })
  }
}

/** Prices show up on most storefront pages (some are statically cached). */
function revalidateStorefront() {
  revalidatePath("/", "layout")
}

export async function createProduct(formData: FormData) {
  await requireAdmin()

  await prisma.product.create({ data: parseProductForm(formData) })

  revalidatePath("/admin/products")
  redirect("/admin/products")
}

export async function updateProduct(productId: string, formData: FormData) {
  await requireAdmin()

  const existing = await prisma.product.findUnique({
    where: { id: productId },
    select: { metadata: true },
  })
  if (!existing) throw new Error("Product not found.")

  await prisma.product.update({
    where: { id: productId },
    data: parseProductForm(formData, existing.metadata),
  })
  await syncBasePrice(productId)

  revalidateStorefront()
  revalidatePath("/admin/products")
  redirect("/admin/products")
}

export async function deleteProduct(productId: string) {
  await requireAdmin()

  await prisma.product.delete({ where: { id: productId } })
  revalidateStorefront()
  revalidatePath("/admin/products")
  redirect("/admin/products")
}

type VariantFormResult = { error: string | null }


/**
 * Reads the attributes declared in storeConfig.variantAttributes (plus
 * colourHex for the swatch) from the form. Attribute keys that aren't in the
 * active config, e.g. a legacy `size` on an old product, are kept as they are.
 */
function parseVariantForm(formData: FormData, existingAttributes: unknown = {}) {
  const sku = String(formData.get("sku") ?? "").trim()
  const stockRaw = String(formData.get("stock") ?? "").trim()
  const priceRaw = String(formData.get("price") ?? "").trim()

  if (!sku) return { error: "SKU is required." } as const
  if (!/^\d+$/.test(stockRaw)) return { error: "Stock must be a whole number of 0 or more." } as const
  if (!PRICE_PATTERN.test(priceRaw)) {
    return { error: "Price must be a positive amount with up to 2 decimal places." } as const
  }

  const attributes: Record<string, string> = {}
  if (existingAttributes && typeof existingAttributes === "object") {
    for (const [key, value] of Object.entries(existingAttributes as Record<string, unknown>)) {
      if (typeof value === "string") attributes[key] = value
    }
  }

  const managedKeys = [...storeConfig.variantAttributes]
  if (managedKeys.includes("colour")) managedKeys.push("colourHex")

  for (const key of managedKeys) {
    const value = String(formData.get(`attr_${key}`) ?? "").trim()
    if (value) attributes[key] = value
    else delete attributes[key]
  }

  if (!storeConfig.variantAttributes.some((key) => attributes[key])) {
    return { error: "Fill in at least one variant attribute." } as const
  }

  // Condition is required and limited to the configured list (exact match).
  if (storeConfig.variantAttributes.includes("condition")) {
    const allowed: string[] = storeConfig.conditions.map((c) => c.value)
    if (!attributes.condition) return { error: "Choose a condition." } as const
    if (!allowed.includes(attributes.condition)) {
      return { error: `Condition must be one of: ${allowed.join(", ")}.` } as const
    }
  }

  return {
    error: null,
    data: {
      sku,
      stock: parseInt(stockRaw, 10),
      price: new Prisma.Decimal(priceRaw),
      attributes,
    },
  } as const
}

function variantErrorMessage(err: unknown): string {
  if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
    return "That SKU is already in use."
  }
  console.error("Variant save failed:", err)
  return "Failed to save variant."
}

export async function createVariant(
  productId: string,
  formData: FormData
): Promise<VariantFormResult> {
  if (!(await isAdmin())) return { error: "Not authorised." }

  const parsed = parseVariantForm(formData)
  if (parsed.error !== null) return { error: parsed.error }

  try {
    await prisma.productVariant.create({
      data: { productId, ...parsed.data },
    })
  } catch (err) {
    return { error: variantErrorMessage(err) }
  }
  await syncBasePrice(productId)

  revalidateStorefront()
  revalidatePath(`/admin/products/${productId}`)
  return { error: null }
}

export async function updateVariant(
  variantId: string,
  productId: string,
  formData: FormData
): Promise<VariantFormResult> {
  if (!(await isAdmin())) return { error: "Not authorised." }

  const existing = await prisma.productVariant.findFirst({
    where: { id: variantId, productId },
    select: { attributes: true },
  })
  if (!existing) return { error: "Variant not found." }

  const parsed = parseVariantForm(formData, existing.attributes)
  if (parsed.error !== null) return { error: parsed.error }

  try {
    await prisma.productVariant.update({
      where: { id: variantId },
      data: parsed.data,
    })
  } catch (err) {
    return { error: variantErrorMessage(err) }
  }
  await syncBasePrice(productId)

  revalidateStorefront()
  revalidatePath(`/admin/products/${productId}`)
  return { error: null }
}

export async function deleteVariant(variantId: string, productId: string) {
  if (!(await isAdmin())) return
  await prisma.productVariant.deleteMany({ where: { id: variantId, productId } })
  await syncBasePrice(productId)
  revalidateStorefront()
  revalidatePath(`/admin/products/${productId}`)
}