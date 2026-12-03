import { EXTRA_FIELDS, extraFieldLabel, isMultilineField } from "@/lib/product-fields"

/**
 * Admin inputs for the extra product fields in storeConfig.productFields
 * (brand / warranty / specs for electronics, material / care for clothing).
 * Stored in Product.metadata; field names are prefixed `meta_`.
 */
export function ProductExtraFields({
  metadata = {},
}: {
  metadata?: Record<string, unknown>
}) {
  if (EXTRA_FIELDS.length === 0) return null

  return (
    <div className="grid grid-cols-2 gap-4">
      {EXTRA_FIELDS.map((key) => {
        const id = `meta_${key}`
        const value = typeof metadata[key] === "string" ? (metadata[key] as string) : ""
        const multiline = isMultilineField(key)
        return (
          <div key={key} className={`space-y-2 ${multiline ? "col-span-2" : ""}`}>
            <label htmlFor={id} className="text-sm font-medium">
              {extraFieldLabel(key)}
            </label>
            {multiline ? (
              <textarea
                id={id}
                name={id}
                rows={4}
                defaultValue={value}
                className="w-full rounded-md border px-3 py-2 text-sm"
              />
            ) : (
              <input
                id={id}
                name={id}
                defaultValue={value}
                className="w-full rounded-md border px-3 py-2 text-sm"
              />
            )}
          </div>
        )
      })}
    </div>
  )
}
