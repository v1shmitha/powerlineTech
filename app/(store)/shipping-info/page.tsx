import type { Metadata } from "next"
import { LegalPage } from "@/engine/components/legal/LegalPage"
import { storeConfig } from "@/engine/lib/config"
import { absoluteUrl } from "@/engine/lib/seo"

export const metadata: Metadata = {
  title: "Shipping Information",
  description: `Shipping rates, delivery times, and coverage for ${storeConfig.name} orders.`,
  alternates: { canonical: absoluteUrl("/shipping-info") },
}

function formatLKR(amount: number) {
  return new Intl.NumberFormat(storeConfig.locale, {
    style: "currency",
    currency: storeConfig.currency,
    minimumFractionDigits: 0,
  }).format(amount)
}

export default function ShippingInfoPage() {
  return (
    <LegalPage title="Shipping Information" updated="July 22, 2026">
      <h2>Delivery Coverage</h2>
      <p>
        We currently deliver island-wide across Sri Lanka.
      </p>

      <h2>Shipping Rates</h2>
      <ul>
        <li>
          Flat rate of {formatLKR(storeConfig.shipping.flatRate)} on all
          orders.
        </li>
        <li>
          Free shipping on orders over{" "}
          {formatLKR(storeConfig.shipping.freeThreshold)}.
        </li>
      </ul>

      <h2>Processing Time</h2>
      <p>
        Orders are processed and dispatched within 1–2 business days of
        payment confirmation.
      </p>

      <h2>Estimated Delivery Time</h2>
      <ul>
        <li>Colombo &amp; suburbs: 1–2 business days after dispatch.</li>
        <li>Rest of Sri Lanka: 2–5 business days after dispatch.</li>
      </ul>

      <h2>Order Tracking</h2>
      <p>
        You&apos;ll receive an email once your order ships. You can also
        check your order status anytime from your account&apos;s order
        history.
      </p>

      <h2>Delays</h2>
      <p>
        Occasionally, deliveries may be delayed due to weather, courier
        volume, or public holidays. We&apos;ll notify you if your order is
        significantly delayed.
      </p>
    </LegalPage>
  )
}
