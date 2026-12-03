import type { Metadata } from "next"
import { LegalPage } from "@/engine/components/legal/LegalPage"
import { storeConfig } from "@/engine/lib/config"
import { absoluteUrl } from "@/engine/lib/seo"

export const metadata: Metadata = {
  title: "Terms of Service",
  description: `The terms and conditions for using ${storeConfig.name} and purchasing our products.`,
  alternates: { canonical: absoluteUrl("/terms") },
}

export default function TermsPage() {
  return (
    <LegalPage title="Terms of Service" updated="July 22, 2026">
      <p>
        These Terms of Service govern your use of the {storeConfig.name}{" "}
        website and any purchases made through it. By placing an order with
        us, you agree to these terms.
      </p>

      <h2>Your Account</h2>
      <p>
        You are responsible for maintaining the confidentiality of your
        account credentials and for all activity that occurs under your
        account. Please notify us immediately of any unauthorised use.
      </p>

      <h2>Orders and Pricing</h2>
      <p>
        All prices are listed in {storeConfig.currency} and include applicable
        taxes unless stated otherwise. We reserve the right to refuse or
        cancel an order at our discretion, including in cases of pricing
        errors or stock unavailability, in which case you will be notified
        and refunded in full.
      </p>

      <h2>Intellectual Property</h2>
      <p>
        All content on this website, including product images, text, and
        branding, is the property of {storeConfig.name} and may not be
        reproduced without permission.
      </p>

      <h2>Limitation of Liability</h2>
      <p>
        We are not liable for any indirect or consequential loss arising from
        your use of this website or products purchased through it, to the
        extent permitted by applicable law.
      </p>

      <h2>Changes to These Terms</h2>
      <p>
        We may update these terms from time to time. Continued use of the
        website after changes are posted constitutes acceptance of the
        updated terms.
      </p>

      <h2>Governing Law</h2>
      <p>
        These terms are governed by the laws of Sri Lanka.
      </p>

      <h2>Contact Us</h2>
      <p>
        For any questions about these terms, contact us at [support email
        address].
      </p>
    </LegalPage>
  )
}
