"use client"

import { useCart } from "@/engine/hooks/useCart"
import Image from "next/image"
import Link from "next/link"

export default function CartPage() {
  const { items, removeItem, updateQuantity, total } = useCart()

  function formatLKR(amount: number) {
    return new Intl.NumberFormat("en-LK", {
      style: "currency",
      currency: "LKR",
      minimumFractionDigits: 0,
    }).format(amount)
  }

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-7xl px-6 py-20 text-center">
        <h1
          className="text-3xl text-foreground"
          style={{ fontFamily: "var(--font-display)" }}
        >
          Your cart is empty
        </h1>
        <p className="mt-3 text-sm text-muted-foreground">
          Looks like you haven&apos;t added anything yet.
        </p>
        <Link
          href="/products"
          className="mt-8 inline-block bg-primary text-primary-foreground px-6 py-3 text-sm font-semibold hover:bg-primary/85 transition-colors rounded-lg"
        >
          Continue Shopping
        </Link>
      </div>
    )
  }

  const cartTotal = total()
  const shippingFee = cartTotal >= 5000 ? 0 : 350
  const orderTotal = cartTotal + shippingFee

  return (
    <div className="mx-auto max-w-7xl px-6 py-12">
      <div className="flex items-center gap-2 text-sm text-muted-foreground mb-6">
        <Link href="/" className="hover:text-foreground">Home</Link>
        <span>/</span>
        <span className="text-foreground">Cart</span>
      </div>
      <h1
        className="text-3xl md:text-4xl text-foreground mb-10"
        style={{ fontFamily: "var(--font-display)" }}
      >
        Shopping Cart
      </h1>

      <div className="grid md:grid-cols-3 gap-12">

        {/* Items */}
        <div className="md:col-span-2 space-y-0 divide-y divide-border">
          {items.map((item) => (
            <div key={item.variantId} className="flex gap-5 py-6">
              <div className="relative w-20 h-28 bg-muted shrink-0 overflow-hidden">
                {item.imageUrl ? (
                  <Image
                    src={item.imageUrl}
                    alt={item.productName}
                    fill
                    sizes="80px"
                    className="object-cover"
                  />
                ) : (
                  <div className="absolute inset-0 bg-muted" />
                )}
              </div>

              <div className="flex-1">
                <div className="flex justify-between">
                  <div>
                    <p className="text-sm font-medium text-foreground">
                      {item.productName}
                    </p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {[item.size, item.colour].filter(Boolean).join(" / ")}
                    </p>
                  </div>
                  <p className="text-sm font-medium text-foreground">
                    {formatLKR(item.price * item.quantity)}
                  </p>
                </div>

                <div className="flex items-center justify-between mt-4">
                  <div className="flex items-center border border-border">
                    <button
                      onClick={() => updateQuantity(item.variantId, item.quantity - 1)}
                      className="w-8 h-8 text-muted-foreground hover:text-foreground text-lg"
                    >
                      −
                    </button>
                    <span className="w-8 text-center text-sm">
                      {item.quantity}
                    </span>
                    <button
                      onClick={() => updateQuantity(item.variantId, item.quantity + 1)}
                      className="w-8 h-8 text-muted-foreground hover:text-foreground text-lg"
                    >
                      +
                    </button>
                  </div>
                  <button
                    onClick={() => removeItem(item.variantId)}
                    className="text-sm text-muted-foreground hover:text-foreground transition-colors"
                  >
                    Remove
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Order Summary */}
        <div className="bg-muted p-6 h-fit">
          <h2
            className="text-lg text-foreground mb-6"
            style={{ fontFamily: "var(--font-display)" }}
          >
            Order Summary
          </h2>

          <div className="space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Subtotal</span>
              <span className="text-foreground">{formatLKR(cartTotal)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Shipping</span>
              <span className="text-foreground">
                {shippingFee === 0 ? "Free" : formatLKR(shippingFee)}
              </span>
            </div>
            {shippingFee > 0 && (
              <p className="text-xs text-muted-foreground">
                Add {formatLKR(5000 - cartTotal)} more for free shipping
              </p>
            )}
            <div className="border-t border-border pt-3 flex justify-between font-medium">
              <span className="text-foreground">Total</span>
              <span className="text-foreground">{formatLKR(orderTotal)}</span>
            </div>
          </div>

          <Link
            href="/checkout"
            className="shine glow-primary mt-6 block w-full bg-primary text-primary-foreground py-3.5 text-sm font-semibold text-center hover:bg-primary/85 transition-colors rounded-lg"
          >
            Proceed to Checkout
          </Link>

          <Link
            href="/products"
            className="mt-3 block w-full border border-border bg-card text-foreground py-3.5 text-sm font-semibold text-center hover:bg-muted transition-colors rounded-lg"
          >
            Continue Shopping
          </Link>
        </div>
      </div>
    </div>
  )
}