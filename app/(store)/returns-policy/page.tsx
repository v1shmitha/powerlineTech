import type { Metadata } from "next"
import { LegalPage } from "@/engine/components/legal/LegalPage"
import { storeConfig } from "@/engine/lib/config"
import { absoluteUrl } from "@/engine/lib/seo"

export const metadata: Metadata = {
  title: "Returns & Refunds",
  description: `Our returns and refund policy for orders placed with ${storeConfig.name}.`,
  alternates: { canonical: absoluteUrl("/returns-policy") },
}

export default function ReturnsPolicyPage() {
  return (
    <LegalPage title="Returns & Refunds" updated="July 22, 2026">
      <p>
        We want you to love what you order. If something isn&apos;t right,
        here&apos;s how returns and refunds work at {storeConfig.name}.
      </p>

      <h2>Return Window</h2>
      <p>
        You may request a return within 7 days of receiving your order.
        Items must be unused, unwashed, and in their original condition with
        all tags attached.
      </p>

      <h2>Non-Returnable Items</h2>
      <ul>
        <li>Items marked as final sale or clearance.</li>
        <li>Innerwear and accessories, for hygiene reasons.</li>
        <li>Items returned without their original tags or packaging.</li>
      </ul>

      <h2>How to Start a Return</h2>
      <p>
        Contact us at [support email address] with your order number and the
        reason for return. We&apos;ll confirm eligibility and provide
        instructions for sending the item back.
      </p>

      <h2>Refunds</h2>
      <p>
        Once we receive and inspect your returned item, we&apos;ll process
        your refund to the original payment method within 7–10 business
        days. Shipping fees are non-refundable unless the return is due to
        our error.
      </p>

      <h2>Damaged or Incorrect Items</h2>
      <p>
        If you receive a damaged, defective, or incorrect item, contact us
        within 48 hours of delivery with photos of the item, and we&apos;ll
        arrange a replacement or full refund at no cost to you.
      </p>

      <h2>Exchanges</h2>
      <p>
        For a different size or colour, we recommend returning the original
        item for a refund and placing a new order, subject to stock
        availability.
      </p>
    </LegalPage>
  )
}
