import type { Metadata } from "next"
import { LegalPage } from "@/engine/components/legal/LegalPage"
import { storeConfig } from "@/engine/lib/config"
import { absoluteUrl } from "@/engine/lib/seo"

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: `How ${storeConfig.name} collects, uses, and protects your personal data.`,
  alternates: { canonical: absoluteUrl("/privacy-policy") },
}

export default function PrivacyPolicyPage() {
  return (
    <LegalPage title="Privacy Policy" updated="July 22, 2026">
      <p>
        This Privacy Policy explains how {storeConfig.name} (&quot;we&quot;,
        &quot;us&quot;) collects, uses, and protects the personal information
        of customers who use our website and make purchases from us.
      </p>

      <h2>Information We Collect</h2>
      <ul>
        <li>Account details: name, email address, and phone number.</li>
        <li>Order details: shipping address, order history, and order value.</li>
        <li>
          Payment information: payments are processed directly by PayHere; we
          do not store your card details on our servers.
        </li>
      </ul>

      <h2>How We Use Your Information</h2>
      <ul>
        <li>To process and fulfil your orders, including delivery and support.</li>
        <li>To manage your account, order history, and saved addresses.</li>
        <li>To send order confirmations and shipping updates by email.</li>
        <li>To improve our products, website, and customer experience.</li>
      </ul>

      <h2>Third Parties We Share Data With</h2>
      <p>
        We use trusted third-party services to operate our store: Supabase
        (account authentication and data storage), PayHere (payment
        processing), and Resend (transactional email delivery). These
        providers only receive the data necessary to perform their service
        and are not permitted to use it for their own purposes.
      </p>

      <h2>Your Rights</h2>
      <p>
        You can review and update your account details at any time from your{" "}
        account settings. To request a copy of your data or ask us to delete
        your account, contact us using the details below.
      </p>

      <h2>Contact Us</h2>
      <p>
        For any questions about this policy or your personal data, contact us
        at [support email address].
      </p>
    </LegalPage>
  )
}
