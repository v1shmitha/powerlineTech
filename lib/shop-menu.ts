// Storefront menu links. The menu data itself comes from getShopMenu()
// (engine/api/shop-menu.ts): conditions from the store config, categories
// from the database (Admin → Categories).

/** Link to the product listing for a condition, optionally narrowed to a category. */
export function shopHref(condition?: string, categorySlug?: string) {
  const params = new URLSearchParams()
  if (condition) params.set("condition", condition)
  if (categorySlug) params.set("category", categorySlug)
  const qs = params.toString()
  return qs ? `/products?${qs}` : "/products"
}
