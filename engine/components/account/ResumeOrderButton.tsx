"use client"

import { useState } from "react"
import Script from "next/script"
import { useRouter } from "next/navigation"
import { resumeOrderPayment } from "@/engine/api/checkout"

/**
 * Reopens PayHere for an existing order that is still awaiting payment.
 * The order keeps its total, coupon and shipping address; nothing is rebuilt
 * from the cart, so no duplicate order is created.
 */
export function ResumeOrderButton({ orderId }: { orderId: string }) {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleResume() {
    setLoading(true)
    setError(null)

    try {
      const result = await resumeOrderPayment(orderId)
      if (result.error || !result.payment) {
        setError(result.error ?? "Could not restart the payment. Please try again.")
        setLoading(false)
        return
      }

      // @ts-ignore: PayHere JS SDK is loaded via the <Script> below
      if (typeof payhere === "undefined") {
        setError(
          "The PayHere payment window didn't load. Refresh the page, and if you use an ad blocker, turn it off for this site."
        )
        setLoading(false)
        return
      }

      const p = result.payment

      // @ts-ignore
      payhere.onCompleted = function () {
        router.push(`/checkout/success?order=${orderId}`)
      }
      // @ts-ignore
      payhere.onDismissed = function () {
        setLoading(false)
        router.refresh()
      }
      // @ts-ignore
      payhere.onError = function (message: string) {
        setError(`Payment error: ${message}`)
        setLoading(false)
      }

      // @ts-ignore
      payhere.startPayment({
        sandbox: p.sandbox,
        merchant_id: p.merchantId,
        return_url: `${window.location.origin}/checkout/success?order=${orderId}`,
        cancel_url: `${window.location.origin}/account/orders`,
        notify_url: `${process.env.NEXT_PUBLIC_APP_URL}/api/payhere/notify`,
        order_id: p.payhereOrderId,
        items: p.items,
        amount: p.amount,
        currency: p.currency,
        hash: p.hash,
        first_name: p.firstName,
        last_name: p.lastName,
        email: p.email,
        phone: p.phone,
        address: p.address,
        city: p.city,
        country: "Sri Lanka",
      })
    } catch (err) {
      console.error("Resume payment failed:", err)
      setError("Something went wrong. Please refresh the page and try again.")
      setLoading(false)
    }
  }

  return (
    <div className="flex flex-col items-end gap-1">
      <Script src="https://www.payhere.lk/lib/payhere.js" strategy="afterInteractive" />
      <button
        onClick={handleResume}
        disabled={loading}
        className="rounded-md bg-primary px-3 py-1.5 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-60"
      >
        {loading ? "Opening payment…" : "Complete Payment"}
      </button>
      {error && <p className="max-w-xs text-right text-xs text-red-400">{error}</p>}
    </div>
  )
}
