import { prisma } from "@/engine/lib/prisma"
import { updateCoupon, deleteCoupon } from "@/engine/api/coupons"
import { DeleteCouponForm } from "@/engine/components/coupon/DeleteCouponForm"
import { notFound } from "next/navigation"
import { AdminBackLink } from "@/engine/components/layout/AdminBackLink"

export default async function EditCouponPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const { id } = await params

  const coupon = await prisma.coupon.findUnique({ where: { id } })

  if (!coupon) notFound()

  const updateWithId = updateCoupon.bind(null, coupon.id)
  const deleteWithId = deleteCoupon.bind(null, coupon.id)

  const expiresAtValue = coupon.expiresAt
    ? coupon.expiresAt.toISOString().slice(0, 10)
    : ""

  return (
    <div className="max-w-lg">
      <AdminBackLink href="/admin/coupons" label="Back to Coupons" />
      <h1 className="text-xl font-semibold">Edit Coupon</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Used {coupon.usedCount} time{coupon.usedCount === 1 ? "" : "s"}
        {coupon.maxUses !== null ? ` of ${coupon.maxUses} allowed` : ""}.
      </p>

      <form action={updateWithId} className="mt-6 space-y-5">
        <div className="space-y-2">
          <label htmlFor="code" className="text-sm font-medium">
            Code
          </label>
          <input
            id="code"
            name="code"
            required
            defaultValue={coupon.code}
            className="w-full rounded-md border px-3 py-2 text-sm font-mono uppercase"
          />
        </div>

        <div className="space-y-2">
          <label htmlFor="description" className="text-sm font-medium">
            Description (internal)
          </label>
          <input
            id="description"
            name="description"
            defaultValue={coupon.description ?? ""}
            className="w-full rounded-md border px-3 py-2 text-sm"
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <label htmlFor="discountType" className="text-sm font-medium">
              Discount Type
            </label>
            <select
              id="discountType"
              name="discountType"
              defaultValue={coupon.discountType}
              className="w-full rounded-md border bg-card px-3 py-2 text-sm"
            >
              <option value="PERCENTAGE">Percentage (%)</option>
              <option value="FIXED">Fixed Amount (LKR)</option>
            </select>
          </div>
          <div className="space-y-2">
            <label htmlFor="discountValue" className="text-sm font-medium">
              Discount Value
            </label>
            <input
              id="discountValue"
              name="discountValue"
              type="number"
              step="0.01"
              min="0"
              required
              defaultValue={Number(coupon.discountValue)}
              className="w-full rounded-md border px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <label htmlFor="minOrderValue" className="text-sm font-medium">
              Min. Order Value (LKR)
            </label>
            <input
              id="minOrderValue"
              name="minOrderValue"
              type="number"
              step="0.01"
              min="0"
              defaultValue={Number(coupon.minOrderValue)}
              className="w-full rounded-md border px-3 py-2 text-sm"
            />
          </div>
          <div className="space-y-2">
            <label htmlFor="maxUses" className="text-sm font-medium">
              Max Uses (optional)
            </label>
            <input
              id="maxUses"
              name="maxUses"
              type="number"
              min="1"
              placeholder="Unlimited"
              defaultValue={coupon.maxUses ?? ""}
              className="w-full rounded-md border px-3 py-2 text-sm"
            />
          </div>
        </div>

        <div className="space-y-2">
          <label htmlFor="expiresAt" className="text-sm font-medium">
            Expires On (optional)
          </label>
          <input
            id="expiresAt"
            name="expiresAt"
            type="date"
            defaultValue={expiresAtValue}
            className="w-full rounded-md border px-3 py-2 text-sm"
          />
        </div>

        <label className="flex items-center gap-2 text-sm font-medium">
          <input type="checkbox" name="isActive" defaultChecked={coupon.isActive} />
          Active
        </label>

        <div className="flex gap-3 pt-2">
          <button
            type="submit"
            className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
          >
            Save Changes
          </button>
          <a href="/admin/coupons" className="rounded-md border px-4 py-2 text-sm font-medium">Cancel</a>
        </div>
      </form>

      <DeleteCouponForm code={coupon.code} deleteAction={deleteWithId} />
    </div>
  )
}
