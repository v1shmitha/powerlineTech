import { StoreType, type PaymentMethodOption } from "@/config/storeTypeConfig"

export const storeConfig = {
  // TODO: swap "XYZ" for the client's actual trading name before launch.
  name: "PowerLine Tech Computers",
  storeType: StoreType.ELECTRONICS,
  currency: "LKR",
  locale: "en-LK",

  theme: {
    primaryColor: "#0f172a",
    accentColor: "#2563eb",
    font: "Inter",
  },

  // Keys read from ProductVariant.attributes (JSON). Drives storefront
  // filters, the product page variant pickers, and cart/email line labels.
  variantAttributes: ["condition", "storage", "ram", "colour"] as readonly string[],
  variantAttributeLabels: {
    condition: "Condition",
    storage: "Storage",
    ram: "RAM",
    colour: "Colour",
  } as Record<string, string>,

  // Fixed, ordered list of product conditions. `value` is what is stored in
  // ProductVariant.attributes.condition and used in ?condition= links; the
  // admin variant editor and the server only accept these values. `icon` is a
  // name from lib/category-icons.ts.
  conditions: [
    { value: "Brand New", label: "Brand New", description: "Sealed, unused stock with full warranty", icon: "PackageCheck" },
    { value: "Used", label: "Used", description: "Tested, pre-owned gear at lower prices", icon: "Recycle" },
  ],

  // Refunds: customers can request a refund this many days after delivery.
  // Keep the returns policy page (app/(store)/returns-policy) in line with it.
  refunds: {
    windowDays: 7,
  },

  paymentMethods: ["CARD", "CASH_ON_DELIVERY", "KOKO"] as readonly PaymentMethodOption[],

  productFields: {
    hasVariants: true,
    variantAxes: ["condition", "storage", "ram", "colour"] as const,
    extraFields: ["brand", "warranty", "specs"],
    hasGender: false,
  },

  filters: ["category", "condition", "storage", "ram", "colour", "price"] as const,

  shipping: {
    freeThreshold: 50000,
    flatRate: 500,
  },

  layout: {
    productCard: "tech" as const,
    listingGrid: "4-col" as const,
    homepage: "hero-deals" as const,
  },

  categories: ["Full PC Deals", "Towers", "Monitors", "Power Supply", "Graphic Cards", "Mouse & Keyboard", "Cables", "Accessories"],
} as const

export type StoreConfig = typeof storeConfig
