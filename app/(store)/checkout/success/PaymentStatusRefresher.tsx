"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"

/**
 * While a card payment is still waiting for PayHere's server-to-server
 * confirmation, re-render the success page every few seconds so it flips
 * to "Payment confirmed" as soon as the notify call lands.
 */
export default function PaymentStatusRefresher({
  intervalMs = 3000,
  maxAttempts = 20,
}: {
  intervalMs?: number
  maxAttempts?: number
}) {
  const router = useRouter()
  const [attempts, setAttempts] = useState(0)

  useEffect(() => {
    if (attempts >= maxAttempts) return
    const t = setTimeout(() => {
      router.refresh()
      setAttempts((a) => a + 1)
    }, intervalMs)
    return () => clearTimeout(t)
  }, [attempts, intervalMs, maxAttempts, router])

  if (attempts >= maxAttempts) {
    return (
      <p className="mt-4 text-xs text-muted-foreground">
        Still waiting for confirmation from PayHere. This can take a few minutes.
        You can safely leave this page; your order status will update automatically.
      </p>
    )
  }

  return (
    <p className="mt-4 flex items-center justify-center gap-2 text-xs text-muted-foreground">
      <span className="h-2 w-2 animate-pulse rounded-full bg-primary" />
      Checking payment status…
    </p>
  )
}
