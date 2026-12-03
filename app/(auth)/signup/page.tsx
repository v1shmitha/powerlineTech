"use client"

import { signUp } from "@/engine/api/auth"
import { useState } from "react"

export default function SignUpPage() {
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(formData: FormData) {
    setLoading(true)
    setError(null)
    const result = await signUp(formData)
    setLoading(false)
    if (result?.error) {
      setError(result.error)
    }
  }

  return (
    <div className="relative isolate flex min-h-screen items-center justify-center overflow-hidden px-4">
      <div className="pointer-events-none absolute inset-0 -z-10 bg-tech-grid [mask-image:radial-gradient(ellipse_at_center,black_20%,transparent_70%)]" />
      <div className="pointer-events-none absolute inset-0 -z-10 bg-glow" />
      <form
        action={handleSubmit}
        className="w-full max-w-sm space-y-5 border border-border p-8 glass-card rounded-xl"
      >
        <h1
          className="text-2xl text-foreground"
          style={{ fontFamily: "var(--font-display, serif)" }}
        >
          Create an account
        </h1>

        {error && (
          <p className="rounded-md bg-red-500/10 px-3 py-2 text-sm text-red-400">
            {error}
          </p>
        )}

        <div className="grid grid-cols-2 gap-4">
          <div className="space-y-2">
            <label
              htmlFor="firstName"
              className="text-xs text-muted-foreground"
            >
              First Name
            </label>
            <input
              id="firstName"
              name="firstName"
              required
              className="w-full border border-border px-3 py-2.5 text-sm text-foreground focus:border-primary focus:ring-2 focus:ring-primary/25 outline-none transition-colors rounded-lg"
            />
          </div>
          <div className="space-y-2">
            <label
              htmlFor="lastName"
              className="text-xs text-muted-foreground"
            >
              Last Name
            </label>
            <input
              id="lastName"
              name="lastName"
              required
              className="w-full border border-border px-3 py-2.5 text-sm text-foreground focus:border-primary focus:ring-2 focus:ring-primary/25 outline-none transition-colors rounded-lg"
            />
          </div>
        </div>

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

        <div className="space-y-2">
          <label
            htmlFor="password"
            className="text-xs text-muted-foreground"
          >
            Password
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

        <button
          type="submit"
          disabled={loading}
          className="shine glow-primary w-full bg-primary text-primary-foreground py-3 text-sm font-semibold hover:bg-primary/90 transition-all disabled:opacity-50 rounded-lg"
        >
          {loading ? "Creating account..." : "Sign up"}
        </button>

        <p className="text-center text-xs text-muted-foreground">
          Already have an account?{" "}
          <a href="/login" className="text-foreground underline underline-offset-2">
            Log in
          </a>
        </p>
      </form>
    </div>
  )
}
