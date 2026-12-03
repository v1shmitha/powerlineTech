import { storeConfig } from "@/engine/lib/config"

/** Attributes that get special treatment (swatch picker, own cart/email field). */
const COLOUR_KEY = "colour"

export function getVariantAttributes(attributes: unknown): Record<string, string> {
  if (!attributes || typeof attributes !== "object") return {}
  const out: Record<string, string> = {}
  for (const [key, value] of Object.entries(attributes as Record<string, unknown>)) {
    if (value !== null && value !== undefined && value !== "") out[key] = String(value)
  }
  return out
}

export function attributeLabel(key: string): string {
  return storeConfig.variantAttributeLabels[key] ?? key.charAt(0).toUpperCase() + key.slice(1)
}

/**
 * Human-readable label for every configured attribute except colour, in
 * config order — e.g. "512GB / 16GB" for electronics, "M" for clothing.
 * The cart and email templates have a fixed `size` + `colour` shape, so this
 * string is what goes into their `size` slot.
 */
export function formatVariantLabel(attributes: unknown): string {
  const attrs = getVariantAttributes(attributes)
  return storeConfig.variantAttributes
    .filter((key) => key !== COLOUR_KEY)
    .map((key) => attrs[key])
    .filter(Boolean)
    .join(" / ")
}

export function getVariantColour(attributes: unknown): string {
  return getVariantAttributes(attributes)[COLOUR_KEY] ?? ""
}

/** Full one-line description, e.g. "512GB / 16GB / Space Grey". */
export function formatVariantSummary(attributes: unknown): string {
  return [formatVariantLabel(attributes), getVariantColour(attributes)].filter(Boolean).join(" / ")
}

export function isColourAttribute(key: string): boolean {
  return key === COLOUR_KEY
}

const CAPACITY_UNITS: Record<string, number> = { MB: 1 / 1024, GB: 1, TB: 1024 }
const SIZE_ORDER = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "XXXL"]

/**
 * Sort attribute values sensibly: capacities numerically (8GB < 16GB < 1TB),
 * clothing sizes in size order, everything else alphabetically.
 */
export function sortAttributeValues(values: string[]): string[] {
  const rank = (v: string): number | null => {
    const cap = v.trim().match(/^(\d+(?:\.\d+)?)\s*(MB|GB|TB)\b/i)
    if (cap) return parseFloat(cap[1]) * CAPACITY_UNITS[cap[2].toUpperCase()]
    const size = SIZE_ORDER.indexOf(v.trim().toUpperCase())
    return size === -1 ? null : size
  }
  return [...values].sort((a, b) => {
    const ra = rank(a)
    const rb = rank(b)
    if (ra !== null && rb !== null) return ra - rb
    if (ra !== null) return -1
    if (rb !== null) return 1
    return a.localeCompare(b)
  })
}
