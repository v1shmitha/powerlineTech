"use client"

import { signIn } from "@/engine/api/auth"
import { useState } from "react"

export default function LoginPage() {
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function handleSubmit(formData: FormData) {
    setLoading(true)
    setError(null)
    // Carry ?next= (e.g. /checkout) through to the sign-in action so the
    // shopper lands back where they were going.
    const next = new URLSearchParams(window.location.search).get("next")
    if (next) formData.set("next", next)
    const result = await signIn(formData)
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
          Log in
        </h1>

        {error && (
          <p className="rounded-md bg-red-500/10 px-3 py-2 text-sm text-red-400">
            {error}
          </p>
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

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <label
              htmlFor="password"
              className="text-xs text-muted-foreground"
            >
              Password
            </label>
            <a
              href="/forgot-password"
              className="text-xs text-muted-foreground underline underline-offset-2"
            >
              Forgot password?
            </a>
          </div>
          <input
            id="password"
            name="password"
            type="password"
            required
            className="w-full border border-border px-3 py-2.5 text-sm text-foreground focus:border-primary focus:ring-2 focus:ring-primary/25 outline-none transition-colors rounded-lg"
          />
        </div>

        <button
          type="submit"
          disabled={loading}
          className="shine glow-primary w-full bg-primary text-primary-foreground py-3 text-sm font-semibold hover:bg-primary/90 transition-all disabled:opacity-50 rounded-lg"
        >
          {loading ? "Logging in..." : "Log in"}
        </button>

        <p className="text-center text-xs text-muted-foreground">
          Don&apos;t have an account?{" "}
          <a href="/signup" className="text-foreground underline underline-offset-2">
            Sign up
          </a>
        </p>
      </form>
    </div>
  )
}
