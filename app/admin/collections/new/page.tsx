import { createCollection } from "@/engine/api/collections"
import { AdminBackLink } from "@/engine/components/layout/AdminBackLink"

export default function NewCollectionPage() {
  return (
    <div className="max-w-lg">
      <AdminBackLink href="/admin/collections" label="Back to Collections" />
      <h1 className="text-xl font-semibold">Add Collection</h1>

      <form action={createCollection} className="mt-6 space-y-5">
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

        <label className="flex items-center gap-2 text-sm font-medium">
          <input type="checkbox" name="isActive" defaultChecked />
          Active
        </label>

        <div className="flex gap-3 pt-2">
          <button
            type="submit"
            className="rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground"
          >
            Create Collection
          </button>
          <a href="/admin/collections" className="rounded-md border px-4 py-2 text-sm font-medium">Cancel</a>
        </div>
      </form>
    </div>
  )
}