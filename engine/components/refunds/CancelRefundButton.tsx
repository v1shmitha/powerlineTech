"use client"

import { useState } from "react"
import { useRouter } from "next/navigation"
import { cancelRefundRequest } from "@/engine/api/refunds"

export function CancelRefundButton({ refundId }: { refundId: string }) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleClick() {
    if (!confirm("Cancel this refund request?")) return
    setLoading(true)
    setError(null)
    const result = await cancelRefundRequest(refundId)
    if (!result.ok) setError(result.error)
    else router.refresh()
    setLoading(false)
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <button
        onClick={handleClick}
        disabled={loading}
        className="text-xs text-red-400 hover:underline disabled:opacity-50"
      >
        {loading ? "Cancelling…" : "Cancel request"}
      </button>
      {error && <p className="text-xs text-red-400">{error}</p>}
    </div>
  )
}
