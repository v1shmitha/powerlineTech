"use client"

import { useCart } from "@/engine/hooks/useCart"
import { useRouter } from "next/navigation"
import type { CartItem } from "@/engine/hooks/useCart"

export function ResumeOrderButton({ items }: { items: CartItem[] }) {
  const { clearCart, addItem } = useCart()
  const router = useRouter()

  function handleResume() {
    clearCart()
    items.forEach((item) => addItem(item))
    router.push("/checkout")
  }

  return (
    <button
      onClick={handleResume}
      className="text-sm text-foreground border-b border-primary hover:text-muted-foreground hover:border-muted-foreground transition-colors"
    >
      Complete Payment
    </button>
  )
}