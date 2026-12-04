import type { Metadata } from "next"
import Link from "next/link"
import { LegalPage } from "@/engine/components/legal/LegalPage"
import { storeConfig } from "@/engine/lib/config"
import { absoluteUrl } from "@/engine/lib/seo"

export const metadata: Metadata = {
  title: "Returns & Refunds",
  description: `Our returns and refund policy for orders placed with ${storeConfig.name}.`,
  alternates: { canonical: absoluteUrl("/returns-policy") },
}

// DRAFT: written to match how refunds work on this site. Have the store owner
// confirm the business terms (non-returnable items, used-item rules) before launch.
export default function ReturnsPolicyPage() {
  const days = storeConfig.refunds.windowDays

  return (
    <LegalPage title="Returns & Refunds" updated="December 3, 2026">
      <p>
        If something isn&apos;t right with your order, we&apos;ll help you sort it out. Here&apos;s how
        returns and refunds work at {storeConfig.name}.
      </p>

      <h2>How long you have</h2>
      <p>
        You can request a refund within {days} days of your order being delivered. The deadline for
        each order is shown on its page in your account.
      </p>

      <h2>How to request a refund</h2>
      <ul>
        <li>
          Sign in and open the order in{" "}
          <Link href="/account/orders" className="underline underline-offset-2">
            My Orders
          </Link>
          . Once it&apos;s delivered, you&apos;ll see a <strong>Request a refund</strong> button.
        </li>
        <li>Choose the items (you can return part of an order), tell us what&apos;s wrong, and submit.</li>
        <li>
          For a faulty, damaged or wrong item, add at least one photo of the problem (up to 5). Photos
          are only seen by our team and are deleted 90 days after your refund is closed.
        </li>
        <li>We review every request and usually reply within 2 business days.</li>
        <li>You can follow the status of your request on the order page: Requested, Approved, then Refunded.</li>
      </ul>

      <h2>Returning the item</h2>
      <p>
        If we need the item back, we&apos;ll contact you to arrange the return. Please send it back with
        all accessories, cables, manuals and the original box where possible, and remove any personal
        data and passwords from computers and storage devices.
      </p>

      <h2>Faulty, damaged or wrong items</h2>
      <p>
        If an item arrives damaged, doesn&apos;t work, or isn&apos;t what you ordered, request a refund as
        soon as you can, ideally within 48 hours of delivery. In these cases we cover the cost of the
        return, and we can include your shipping fee in the refund.
      </p>

      <h2>Items we can&apos;t take back</h2>
      <ul>
        <li>Items that have been physically damaged, modified or repaired after delivery.</li>
        <li>Software, licence keys and digital products once opened or activated.</li>
        <li>Items returned without their main parts or accessories.</li>
      </ul>

      <h2>How much you get back</h2>
      <p>
        You get back what you paid for the items you return. If you used a discount code, the refund
        is for the discounted price. Shipping fees are not refunded unless the return is due to our
        mistake (faulty, damaged or wrong item).
      </p>

      <h2>How you&apos;re refunded</h2>
      <ul>
        <li>
          <strong>Card payments:</strong> refunded to the card you paid with. Once sent, it usually
          appears on your statement within 7 to 14 business days, depending on your bank.
        </li>
        <li>
          <strong>Cash on delivery:</strong> refunded by bank transfer to the account you give us in
          your request, usually within 1 to 3 business days of being sent. We delete your bank details
          once the refund is complete.
        </li>
      </ul>
      <p>We&apos;ll email you when your refund is approved and again when the money has been sent.</p>

      <h2>Warranty</h2>
      <p>
        Problems that appear after the refund window are handled under the item&apos;s warranty. Warranty
        details are shown on each product page.
      </p>
    </LegalPage>
  )
}
