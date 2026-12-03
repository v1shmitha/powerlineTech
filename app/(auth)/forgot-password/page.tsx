"use client"

import { useState } from "react"
import { MailCheck } from "lucide-react"
import { requestPasswordReset } from "@/engine/api/auth"

export default function ForgotPasswordPage() {
  const [error, setError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)
  const [loading, setLoading] = useState(false)
  const [submittedEmail, setSubmittedEmail] = useState("")

  async function handleSubmit(formData: FormData) {
    setLoading(true)
    setError(null)
    const result = await requestPasswordReset(formData)
    setLoading(false)
    if (result?.error) {
      setError(result.error)
    } else {
      setSubmittedEmail(formData.get("email") as string)
      setSent(true)
    }
  }

  if (sent) {
    return (
      <div className="relative isolate flex min-h-screen items-center justify-center overflow-hidden px-4">
      <div className="pointer-events-none absolute inset-0 -z-10 bg-tech-grid [mask-image:radial-gradient(ellipse_at_center,black_20%,transparent_70%)]" />
      <div className="pointer-events-none absolute inset-0 -z-10 bg-glow" />
        <div className="w-full max-w-sm border border-border p-8 text-center glass-card rounded-xl">
          <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-full bg-muted">
            <MailCheck className="h-5 w-5 text-foreground" strokeWidth={1.5} />
          </div>

          <h1
            className="text-2xl text-foreground"
            style={{ fontFamily: "var(--font-display, serif)" }}
          >
            Check your email
          </h1>

          <p className="mt-3 text-sm text-muted-foreground leading-relaxed">
            We&apos;ve sent a link to reset your password to{" "}
            <span className="font-medium text-foreground">{submittedEmail}</span>.
          </p>

          <div className="mt-6 border-t border-border pt-5">
            <p className="text-xs text-muted-foreground leading-relaxed">
              Didn&apos;t get it? Check your spam folder, or try sending it
              again.
            </p>
          </div>

          <a
            href="/login"
            className="mt-6 inline-block text-sm text-foreground border-b border-primary pb-0.5"
          >
            Back to log in
          </a>
        </div>
      </div>
    )
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center px-4">
      <form
        action={handleSubmit}
        className="w-full max-w-sm space-y-5 border border-border p-8 glass-card rounded-xl"
      >
        <div>
          <h1
            className="text-2xl text-foreground"
            style={{ fontFamily: "var(--font-display, serif)" }}
          >
            Reset your password
          </h1>
          <p className="mt-2 text-sm text-muted-foreground leading-relaxed">
            Enter the email associated with your account and we&apos;ll send
            you a link to reset your password.
          </p>
        </div>

        {error && (
          <div className="rounded-md bg-red-500/10 px-3 py-2 text-sm text-red-400">
            <p>{error}</p>
            {error.includes("No account found") && (
              <p className="mt-1">
                <a href="/signup" className="underline underline-offset-2">
                  Create an account
                </a>{" "}
                instead?
              </p>
            )}
          </div>
        )}

        <div className="space-y-2">
          <label
            htmlFor="email"
            className="text-xs text-muted-foreground"
          >
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            required
            className="w-full border border-border px-3 py-2.5 text-sm text-foreground focus:border-primary focus:ring-2 focus:ring-primary/25 outline-none transition-colors rounded-lg"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="shine glow-primary w-full bg-primary text-primary-foreground py-3 text-sm font-semibold hover:bg-primary/90 transition-all disabled:opacity-50 rounded-lg"
        >
          {loading ? "Sending..." : "Send reset link"}
        </button>

        <p className="text-center text-xs text-muted-foreground">
          <a href="/login" className="text-foreground underline underline-offset-2">
            Back to log in
          </a>
        </p>
      </form>
    </div>
  )
}
