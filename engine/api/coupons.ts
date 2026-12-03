"use server"

import { prisma } from "@/engine/lib/prisma"
import { requireAdmin } from "@/lib/admin-auth"
import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"

function formatLKR(amount: number) {
  return new Intl.NumberFormat("en-LK", {
    style: "currency",
    currency: "LKR",
    minimumFractionDigits: 0,
  }).format(amount)
}

/**
 * Authoritative coupon check — used both for the checkout "Apply" preview
 * and again inside order creation, so a stale/expired/maxed-out code can
 * never be trusted from client state alone.
 */
export async function validateCoupon(rawCode: string, subtotal: number) {
  const code = rawCode.trim().toUpperCase()

  if (!code) {
    return { valid: false as const, error: "Enter a coupon code." }
  }

  const coupon = await prisma.coupon.findUnique({ where: { code } })

  if (!coupon || !coupon.isActive) {
    return { valid: false as const, error: "Invalid coupon code." }
  }

  if (coupon.expiresAt && coupon.expiresAt < new Date()) {
    return { valid: false as const, error: "This coupon has expired." }
  }

  if (coupon.maxUses !== null && coupon.usedCount >= coupon.maxUses) {
    return { valid: false as const, error: "This coupon has reached its usage limit." }
  }

  const minOrderValue = Number(coupon.minOrderValue)
  if (subtotal < minOrderValue) {
    return {
      valid: false as const,
      error: `This coupon requires a minimum order of ${formatLKR(minOrderValue)}.`,
    }
  }

  const discountAmount =
    coupon.discountType === "PERCENTAGE"
      ? Math.round(subtotal * (Number(coupon.discountValue) / 100))
      : Math.min(Number(coupon.discountValue), subtotal)

  return { valid: true as const, coupon, discountAmount }
}

/** Client-facing preview used by the checkout "Apply" button. */
export async function checkCoupon(code: string, subtotal: number) {
  const result = await validateCoupon(code, subtotal)
  if (!result.valid) return { error: result.error }
  return { discountAmount: result.discountAmount, code: result.coupon.code }
}

// ─── Admin CRUD ──────────────────────────────────────────

export async function createCoupon(formData: FormData) {
  await requireAdmin()

  const code = (formData.get("code") as string).trim().toUpperCase()
  const description = formData.get("description") as string
  const discountType = formData.get("discountType") as "PERCENTAGE" | "FIXED"
  const discountValue = formData.get("discountValue") as string
  const minOrderValue = formData.get("minOrderValue") as string
  const maxUses = formData.get("maxUses") as string
  const expiresAt = formData.get("expiresAt") as string
  const isActive = formData.get("isActive") === "on"

  await prisma.coupon.create({
    data: {
      code,
      description: description || undefined,
      discountType,
      discountValue: parseFloat(discountValue) || 0,
      minOrderValue: parseFloat(minOrderValue) || 0,
      maxUses: maxUses ? parseInt(maxUses, 10) : null,
      expiresAt: expiresAt ? new Date(expiresAt) : null,
      isActive,
    },
  })

  revalidatePath("/admin/coupons")
  redirect("/admin/coupons")
}

export async function updateCoupon(couponId: string, formData: FormData) {
  await requireAdmin()

  const code = (formData.get("code") as string).trim().toUpperCase()
  const description = formData.get("description") as string
  const discountType = formData.get("discountType") as "PERCENTAGE" | "FIXED"
  const discountValue = formData.get("discountValue") as string
  const minOrderValue = formData.get("minOrderValue") as string
  const maxUses = formData.get("maxUses") as string
  const expiresAt = formData.get("expiresAt") as string
  const isActive = formData.get("isActive") === "on"

  await prisma.coupon.update({
    where: { id: couponId },
    data: {
      code,
      description: description || undefined,
      discountType,
      discountValue: parseFloat(discountValue) || 0,
      minOrderValue: parseFloat(minOrderValue) || 0,
      maxUses: maxUses ? parseInt(maxUses, 10) : null,
      expiresAt: expiresAt ? new Date(expiresAt) : null,
      isActive,
    },
  })

  revalidatePath("/admin/coupons")
  redirect("/admin/coupons")
}

export async function deleteCoupon(couponId: string) {
  await requireAdmin()

  await prisma.coupon.delete({ where: { id: couponId } })
  revalidatePath("/admin/coupons")
  redirect("/admin/coupons")
}
