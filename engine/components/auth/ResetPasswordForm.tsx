"use client"

import { useState } from "react"
import { CheckCircle2 } from "lucide-react"
import { updatePassword } from "@/engine/api/auth"

export function ResetPasswordForm() {
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState(false)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(formData: FormData) {
    const password = formData.get("password") as string
    const confirmPassword = formData.get("confirmPassword") as string

    if (password !== confirmPassword) {
      setError("Passwords do not match.")
      return
    }

    setLoading(true)
    setError(null)
    const result = await updatePassword(formData)
    setLoading(false)

    if (result?.error) {
      setError(result.error)
    } else {
      setDone(true)
    }
  }

  if (done) {
    return (
      <div className="w-full max-w-sm border border-border p-8 text-center glass-card rounded-xl">
        <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-full bg-muted">
          <CheckCircle2 className="h-5 w-5 text-foreground" strokeWidth={1.5} />
        </div>
        <h1
          className="text-2xl text-foreground"
          style={{ fontFamily: "var(--font-display, serif)" }}
        >
          Password updated
        </h1>
        <p className="mt-3 text-sm text-muted-foreground leading-relaxed">
          Your password has been changed successfully.
        </p>
        <a
          href="/account"
          className="mt-6 inline-block w-full bg-primary text-primary-foreground py-3 text-sm font-semibold hover:bg-primary/85 transition-colors rounded-lg"
        >
          Continue to your account
        </a>
      </div>
    )
  }

  return (
    <form
      action={handleSubmit}
      className="w-full max-w-sm space-y-5 border border-border p-8 glass-card rounded-xl"
    >
      <h1
        className="text-2xl text-foreground"
        style={{ fontFamily: "var(--font-display, serif)" }}
      >
        Set a new password
      </h1>

      {error && (
        <p className="rounded-md bg-red-500/10 px-3 py-2 text-sm text-red-400">
          {error}
        </p>
      )}

      <div className="space-y-2">
        <label
          htmlFor="password"
          className="text-xs text-muted-foreground"
        >
          New Password
        </label>
        <input
          id="password"
          name="password"
          type="password"
          required
          minLength={6}
          className="w-full border border-border px-3 py-2.5 text-sm text-foreground focus:border-primary focus:ring-2 focus:ring-primary/25 outline-none transition-colors rounded-lg"
        />
      </div>

      <div className="space-y-2">
        <label
          htmlFor="confirmPassword"
          className="text-xs text-muted-foreground"
        >
          Confirm Password
        </label>
        <input
          id="confirmPassword"
          name="confirmPassword"
          type="password"
          required
          minLength={6}
          className="w-full border border-border px-3 py-2.5 text-sm text-foreground focus:border-primary focus:ring-2 focus:ring-primary/25 outline-none transition-colors rounded-lg"
        />
      </div>

      <button
        type="submit"
        disabled={loading}
        className="shine glow-primary w-full bg-primary text-primary-foreground py-3 text-sm font-semibold hover:bg-primary/90 transition-all disabled:opacity-50 rounded-lg"
      >
        {loading ? "Updating..." : "Update password"}
      </button>
    </form>
  )
}
