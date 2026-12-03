"use client"

import { useState, useMemo } from "react"
import { Minus, Plus } from "lucide-react"
import { useCart } from "@/engine/hooks/useCart"
import {
  formatVariantLabel,
  getVariantAttributes,
  getVariantColour,
  isColourAttribute,
} from "@/lib/variants"

type Variant = {
  id: string
  sku: string
  stock: number
  price: number
  attributes: unknown
}

type Product = {
  id: string
  name: string
  slug: string
  basePrice: number
  image: string | null
}

export type AttributeOption = {
  key: string
  label: string
  values: string[]
}

export default function AddToCartButton({
  product,
  variants,
  attributeOptions,
}: {
  product: Product
  variants: Variant[]
  attributeOptions: AttributeOption[]
}) {
  const { addItem } = useCart()
  const keys = attributeOptions.map((o) => o.key)

  const parsedVariants = useMemo(
    () => variants.map((v) => ({ ...v, attrs: getVariantAttributes(v.attributes) })),
    [variants]
  )

  // Start on the first in-stock variant so the default selection is buyable.
  const [selected, setSelected] = useState<Record<string, string>>(() => {
    const start = parsedVariants.find((v) => v.stock > 0) ?? parsedVariants[0]
    const initial: Record<string, string> = {}
    for (const key of keys) {
      initial[key] = start?.attrs[key] ?? attributeOptions.find((o) => o.key === key)?.values[0] ?? ""
    }
    return initial
  })
  const [added, setAdded] = useState(false)
  const [requestedQuantity, setQuantity] = useState(1)

  const matches = (attrs: Record<string, string>, selection: Record<string, string>) =>
    keys.every((key) => (attrs[key] ?? "") === (selection[key] ?? ""))

  const selectedVariant = parsedVariants.find((v) => matches(v.attrs, selected))
  const outOfStock = selectedVariant ? selectedVariant.stock === 0 : true

  /** A value is available if some in-stock variant has it alongside the other current selections. */
  function isAvailable(key: string, value: string) {
    return parsedVariants.some(
      (v) => v.stock > 0 && matches(v.attrs, { ...selected, [key]: value })
    )
  }

  /**
   * Picking a value that doesn't combine with the current selection (e.g.
   * 1TB only comes with 32GB RAM) jumps to the closest variant that has it,
   * instead of leaving the customer on a combination that doesn't exist.
   */
  function select(key: string, value: string) {
    const next = { ...selected, [key]: value }
    if (parsedVariants.some((v) => matches(v.attrs, next))) {
      setSelected(next)
      return
    }
    const candidates = parsedVariants.filter((v) => v.attrs[key] === value)
    const fallback = candidates.find((v) => v.stock > 0) ?? candidates[0]
    if (!fallback) return
    const snapped: Record<string, string> = {}
    for (const k of keys) snapped[k] = fallback.attrs[k] ?? ""
    setSelected(snapped)
  }

  // Derived rather than synced in an effect: switching to a lower-stock
  // variant can't leave a higher quantity selected.
  const maxQuantity = Math.max(selectedVariant?.stock ?? 1, 1)
  const quantity = Math.min(Math.max(requestedQuantity, 1), maxQuantity)

  function handleAddToCart() {
    if (!selectedVariant || outOfStock) return

    addItem({
      variantId: selectedVariant.id,
      productId: product.id,
      productName: product.name,
      sku: selectedVariant.sku,
      // The cart's item shape is fixed (size + colour); `size` carries every
      // non-colour attribute, e.g. "512GB / 16GB".
      size: formatVariantLabel(selectedVariant.attributes),
      colour: getVariantColour(selectedVariant.attributes),
      price: selectedVariant.price,
      quantity,
      imageUrl: product.image,
    })

    setAdded(true)
    setQuantity(1)
    setTimeout(() => setAdded(false), 2000)
  }

  return (
    <div className="space-y-5">
      {attributeOptions.map((option) =>
        isColourAttribute(option.key) ? (
          <div key={option.key}>
            <p className="text-xs text-muted-foreground mb-3">
              {option.label} —{" "}
              <span className="normal-case tracking-normal text-foreground">
                {selected[option.key]}
              </span>
            </p>
            <div className="flex flex-wrap gap-2">
              {option.values.map((value) => {
                const hex = parsedVariants.find((v) => v.attrs[option.key] === value)?.attrs.colourHex
                return (
                  <button
                    key={value}
                    type="button"
                    onClick={() => select(option.key, value)}
                    title={value}
                    aria-label={value}
                    aria-pressed={selected[option.key] === value}
                    className={`w-8 h-8 rounded-full border-2 transition-all ${
                      selected[option.key] === value
                        ? "border-primary scale-110"
                        : "border-transparent hover:border-muted-foreground"
                    } ${isAvailable(option.key, value) ? "" : "opacity-40"}`}
                    style={{ backgroundColor: hex ?? "#E0E0E0" }}
                  />
                )
              })}
            </div>
          </div>
        ) : (
          <div key={option.key}>
            <p className="text-xs text-muted-foreground mb-3">
              {option.label}
            </p>
            <div className="flex flex-wrap gap-2">
              {option.values.map((value) => {
                const isSelected = selected[option.key] === value
                return (
                  <button
                    key={value}
                    type="button"
                    onClick={() => select(option.key, value)}
                    aria-pressed={isSelected}
                    className={`min-w-11 h-11 px-3 rounded-lg text-xs border transition-colors ${
                      isSelected
                        ? "bg-primary text-primary-foreground border-primary"
                        : isAvailable(option.key, value)
                        ? "border-border text-foreground hover:border-primary"
                        : "border-border text-muted-foreground/50 line-through"
                    }`}
                  >
                    {value}
                  </button>
                )
              })}
            </div>
          </div>
        )
      )}

      {/* Stock info */}
      {selectedVariant && (
        <p className="text-xs text-muted-foreground">
          {selectedVariant.stock === 0
            ? "Out of stock"
            : selectedVariant.stock <= 3
            ? `Only ${selectedVariant.stock} left`
            : "In stock"}
        </p>
      )}

      {/* Quantity selector */}
      {!outOfStock && selectedVariant && (
        <div>
          <p className="text-xs text-muted-foreground mb-3">
            Quantity
          </p>
          <div className="flex items-center border border-border w-fit">
            <button
              type="button"
              onClick={() => setQuantity(Math.max(1, quantity - 1))}
              disabled={quantity <= 1}
              aria-label="Decrease quantity"
              className="w-9 h-9 flex items-center justify-center text-foreground hover:bg-muted disabled:text-muted-foreground/40 disabled:cursor-not-allowed transition-colors"
            >
              <Minus className="w-3.5 h-3.5" />
            </button>
            <span className="w-10 text-center text-sm text-foreground">
              {quantity}
            </span>
            <button
              type="button"
              onClick={() => setQuantity(Math.min(maxQuantity, quantity + 1))}
              disabled={quantity >= selectedVariant.stock}
              aria-label="Increase quantity"
              className="w-9 h-9 flex items-center justify-center text-foreground hover:bg-muted disabled:text-muted-foreground/40 disabled:cursor-not-allowed transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* Add to cart */}
      <button
        type="button"
        onClick={handleAddToCart}
        disabled={outOfStock || !selectedVariant}
        className={`shine w-full rounded-lg py-3.5 text-sm font-semibold transition-all ${
          added
            ? "bg-emerald-600 text-primary-foreground cursor-default"
            : outOfStock || !selectedVariant
            ? "bg-muted text-muted-foreground cursor-not-allowed"
            : "glow-primary bg-primary text-primary-foreground hover:bg-primary/90"
        }`}
      >
        {added ? "Added to Cart" : outOfStock ? "Out of Stock" : "Add to Cart"}
      </button>
    </div>
  )
}
