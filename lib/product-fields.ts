import { storeConfig } from "@/engine/lib/config"

/** Extra product fields declared by the active store config, e.g. brand / warranty / specs. */
export const EXTRA_FIELDS: readonly string[] = storeConfig.productFields.extraFields

/** Long-form fields get a textarea in admin and keep line breaks on the storefront. */
const MULTILINE_FIELDS = new Set(["specs", "careInstructions", "description"])

/** "careInstructions" → "Care Instructions" */
export function extraFieldLabel(key: string): string {
  return key.replace(/([A-Z])/g, " $1").replace(/^./, (c) => c.toUpperCase())
}

export function isMultilineField(key: string): boolean {
  return MULTILINE_FIELDS.has(key)
}
