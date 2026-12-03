import { createElement } from "react"
import type { LucideProps } from "lucide-react"
import { getCategoryIcon } from "@/lib/category-icons"

/** Renders a registry icon by its stored name; unknown or empty names use the fallback icon. */
export function CategoryIcon({ icon, ...props }: { icon: string | null | undefined } & Omit<LucideProps, "ref">) {
  return createElement(getCategoryIcon(icon), props)
}
