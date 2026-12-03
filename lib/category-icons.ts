// The fixed set of icons an admin can pick for a category (and that the store
// config uses for conditions). Categories store the icon *name*; components
// are resolved here, on whichever side renders them.

import {
  Package,
  PcCase,
  Monitor,
  PlugZap,
  Gpu,
  Keyboard,
  Mouse,
  Cable,
  Headphones,
  HardDrive,
  Cpu,
  MemoryStick,
  Router,
  Laptop,
  Printer,
  Speaker,
  Webcam,
  Gamepad2,
  Server,
  Tag,
  PackageCheck,
  Recycle,
  type LucideIcon,
} from "lucide-react"

export const CATEGORY_ICONS = {
  Package,
  PcCase,
  Monitor,
  PlugZap,
  Gpu,
  Keyboard,
  Mouse,
  Cable,
  Headphones,
  HardDrive,
  Cpu,
  MemoryStick,
  Router,
  Laptop,
  Printer,
  Speaker,
  Webcam,
  Gamepad2,
  Server,
  Tag,
  PackageCheck,
  Recycle,
} satisfies Record<string, LucideIcon>

export type CategoryIconName = keyof typeof CATEGORY_ICONS

export const CATEGORY_ICON_NAMES = Object.keys(CATEGORY_ICONS) as CategoryIconName[]

export const FALLBACK_ICON: LucideIcon = Tag

export function isCategoryIconName(name: unknown): name is CategoryIconName {
  return typeof name === "string" && Object.hasOwn(CATEGORY_ICONS, name)
}

/** The icon component for a stored name; unknown or empty names get the fallback. */
export function getCategoryIcon(name: string | null | undefined): LucideIcon {
  return isCategoryIconName(name) ? CATEGORY_ICONS[name] : FALLBACK_ICON
}
