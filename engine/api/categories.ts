"use server"

import { prisma } from "@/engine/lib/prisma"
import { requireAdmin } from "@/lib/admin-auth"
import { revalidatePath, updateTag } from "next/cache"
import { isCategoryIconName } from "@/lib/category-icons"
import { SHOP_MENU_TAG } from "@/engine/api/shop-menu"
import { redirect } from "next/navigation"

function slugify(text: string) {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "")
}

/** Only icons from the registry are stored; anything else becomes null. */
function parseIcon(formData: FormData) {
  const icon = String(formData.get("icon") ?? "").trim()
  return isCategoryIconName(icon) ? icon : null
}

export async function createCategory(formData: FormData) {
  await requireAdmin()

  const name = formData.get("name") as string
  const description = formData.get("description") as string
  const sortOrder = formData.get("sortOrder") as string
  const isActive = formData.get("isActive") === "on"

  await prisma.category.create({
    data: {
      name,
      slug: slugify(name),
      description: description || undefined,
      sortOrder: parseInt(sortOrder, 10) || 0,
      isActive,
      icon: parseIcon(formData),
    },
  })

  updateTag(SHOP_MENU_TAG)
  revalidatePath("/admin/categories")
  redirect("/admin/categories")
}

export async function updateCategory(categoryId: string, formData: FormData) {
  await requireAdmin()

  const name = formData.get("name") as string
  const description = formData.get("description") as string
  const sortOrder = formData.get("sortOrder") as string
  const isActive = formData.get("isActive") === "on"

  await prisma.category.update({
    where: { id: categoryId },
    data: {
      name,
      slug: slugify(name),
      description: description || undefined,
      sortOrder: parseInt(sortOrder, 10) || 0,
      isActive,
      icon: parseIcon(formData),
    },
  })

  updateTag(SHOP_MENU_TAG)
  revalidatePath("/admin/categories")
  redirect("/admin/categories")
}

export async function deleteCategory(categoryId: string) {
  await requireAdmin()

  await prisma.category.delete({ where: { id: categoryId } })
  updateTag(SHOP_MENU_TAG)
  revalidatePath("/admin/categories")
  redirect("/admin/categories")
}