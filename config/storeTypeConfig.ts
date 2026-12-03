// config/storeTypeConfig.ts

export const StoreType = {
  CLOTHING: "CLOTHING",
  ELECTRONICS: "ELECTRONICS",
} as const

export type StoreType = (typeof StoreType)[keyof typeof StoreType]

/**
 * Payment options a store config can offer at checkout. These are UI/config
 * identifiers — the checkout action maps them onto the DB `PaymentMethod`
 * enum (e.g. CASH_ON_DELIVERY → COD).
 */
export type PaymentMethodOption = "CARD" | "CASH_ON_DELIVERY" | "KOKO"
