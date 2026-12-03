"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { PackageCheck } from "lucide-react"
import { confirmOrderDelivered } from "@/engine/api/orders"

export function ConfirmDeliveredButton({
  orderId,
  size = "default",
}: {
  orderId: string
  size?: "default" | "sm"
}) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleConfirm() {
    if (
      !confirm(
        "Confirm that you've received this order and everything is in good condition?"
      )
    )
      return
    setLoading(true)
    setError(null)
    try {
      const result = await confirmOrderDelivered(orderId)
      if (result?.error) {
        setError(result.error)
      } else {
        router.refresh()
      }
    } catch {
      setError("Something went wrong. Please refresh the page and try again.")
    }
    setLoading(false)
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        onClick={handleConfirm}
        disabled={loading}
        className={`inline-flex items-center gap-1.5 rounded-md bg-primary font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-60 ${
          size === "sm" ? "px-3 py-1.5 text-sm" : "px-4 py-2 text-sm"
        }`}
      >
        <PackageCheck className="h-4 w-4" />
        {loading ? "Confirming…" : "I've received my order"}
      </button>
      {error && <p className="max-w-xs text-right text-xs text-red-400">{error}</p>}
    </div>
  )
}
