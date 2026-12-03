import { createCategory } from "@/engine/api/categories"
import { AdminBackLink } from "@/engine/components/layout/AdminBackLink"
import { CategoryIconPicker } from "@/engine/components/category/CategoryIconPicker"

export default function NewCategoryPage() {
  return (
    <div className="max-w-lg">
      <AdminBackLink href="/admin/categories" label="Back to Categories" />
      <h1 className="text-xl font-semibold">Add Category</h1>

      <form action={createCategory} className="mt-6 space-y-5">
        <div className="space-y-2">
          <label htmlFor="name" className="text-sm font-medium">
            Name
          </label>
          <input
            id="name"
            name="name"
            required
            className="w-full rounded-md border px-3 py-2 text-sm"
          />
        </div>

        <div className="space-y-2">
          <label htmlFor="description" className="text-sm font-medium">
            Description
          </label>
          <textarea
            id="description"
            name="description"
            rows={3}
            className="w-full rounded-md border px-3 py-2 text-sm"
          />
        </div>

        <div className="space-y-2">
          <label htmlFor="sortOrder" className="text-sm font-medium">
            Sort order
          </label>
          <input
            id="sortOrder"
            name="sortOrder"
            type="number"
            defaultValue={0}
            className="w-full rounded-md border px-3 py-2 text-sm"
          />
        </div>

        <CategoryIconPicker />

        <label className="flex items-center gap-2 text-sm font-medium">
          <input type="checkbox" name="isActive" defaultChecked />
          Active
        </label>

        <div className="flex gap-3 pt-2">
          <button
            type="submit"
            className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
          >
            Create Category
          </button>
          <a href="/admin/categories" className="rounded-md border px-4 py-2 text-sm font-medium">Cancel</a>
        </div>
      </form>
    </div>
  )
}