"use client"

import { useEffect, useRef, useState } from "react"
import { createPortal } from "react-dom"
import { usePathname } from "next/navigation"
import { X } from "lucide-react"
import { signInInline } from "@/engine/api/auth"

const input =
  "w-full rounded-lg border border-border bg-card px-3 py-2.5 text-sm text-foreground outline-none transition-colors focus:border-primary focus:ring-2 focus:ring-primary/25"

/**
 * Sign-in popup. Rendered into <body> via a portal, so it works even when the
 * trigger sits inside a product card link.
 */
export function LoginModal({
  open,
  onClose,
  onSuccess,
  title = "Log in to continue",
  message,
}: {
  open: boolean
  onClose: () => void
  onSuccess: () => void | Promise<void>
  title?: string
  message?: string
}) {
  const pathname = usePathname()
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const emailRef = useRef<HTMLInputElement>(null)

  // Escape to close, lock page scroll, focus the email field.
  useEffect(() => {
    if (!open) return
    // Capture phase: runs before the popup's own stopPropagation below.
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose()
    document.addEventListener("keydown", onKey, true)
    const prevOverflow = document.body.style.overflow
    document.body.style.overflow = "hidden"
    const t = setTimeout(() => emailRef.current?.focus(), 50)
    return () => {
      document.removeEventListener("keydown", onKey, true)
      document.body.style.overflow = prevOverflow
      clearTimeout(t)
    }
  }, [open, onClose])

  useEffect(() => {
    if (!open) setError(null)
  }, [open])

  if (!open || typeof document === "undefined") return null

  async function handleSubmit(formData: FormData) {
    setLoading(true)
    setError(null)
    try {
      const result = await signInInline(formData)
      if (!result.ok) {
        setError(result.error)
        setLoading(false)
        return
      }
      await onSuccess()
    } catch {
      setError("Something went wrong. Please try again.")
    }
    setLoading(false)
  }

  const next = encodeURIComponent(pathname || "/")

  return createPortal(
    // React events bubble through portals to React parents (e.g. a product
    // card <Link>), so stop them here to keep clicks inside the popup.
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center p-0 sm:items-center sm:p-4"
      onClick={(e) => e.stopPropagation()}
      onMouseDown={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.stopPropagation()}
    >
      <div className="absolute inset-0 bg-black/70" onClick={onClose} aria-hidden />
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="login-modal-title"
        className="animate-fade-up relative w-full max-w-sm rounded-t-2xl border border-border bg-popover p-6 shadow-2xl sm:rounded-xl"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close"
          className="absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground hover:bg-muted hover:text-foreground"
        >
          <X className="h-4 w-4" />
        </button>

        <h2 id="login-modal-title" className="text-xl font-bold text-foreground">
          {title}
        </h2>
        {message && <p className="mt-1 text-sm text-muted-foreground">{message}</p>}

        <form action={handleSubmit} className="mt-5 space-y-4">
          {error && (
            <p className="rounded-md bg-red-500/10 px-3 py-2 text-sm text-red-400">{error}</p>
          )}
          <div className="space-y-1.5">
            <label htmlFor="login-modal-email" className="text-xs text-muted-foreground">Email</label>
            <input
              ref={emailRef}
              id="login-modal-email"
              name="email"
              type="email"
              autoComplete="email"
              required
              className={input}
            />
          </div>
          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <label htmlFor="login-modal-password" className="text-xs text-muted-foreground">Password</label>
              <a href="/forgot-password" className="text-xs text-muted-foreground underline underline-offset-2 hover:text-foreground">
                Forgot password?
              </a>
            </div>
            <input
              id="login-modal-password"
              name="password"
              type="password"
              autoComplete="current-password"
              required
              className={input}
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-primary py-3 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90 disabled:opacity-60"
          >
            {loading ? "Logging in…" : "Log in"}
          </button>
        </form>

        <p className="mt-4 text-center text-xs text-muted-foreground">
          New here?{" "}
          <a href={`/signup?next=${next}`} className="font-medium text-foreground underline underline-offset-2 hover:text-primary">
            Create an account
          </a>
        </p>
      </div>
    </div>,
    document.body
  )
}
