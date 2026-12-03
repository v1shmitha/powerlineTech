import { createClient } from "@/engine/lib/supabase/server"
import { ResetPasswordForm } from "@/engine/components/auth/ResetPasswordForm"

export default async function ResetPasswordPage() {
  const supabase = await createClient()
  const { data } = await supabase.auth.getUser()

  if (!data.user) {
    return (
      <div className="relative isolate flex min-h-screen items-center justify-center overflow-hidden px-4">
      <div className="pointer-events-none absolute inset-0 -z-10 bg-tech-grid [mask-image:radial-gradient(ellipse_at_center,black_20%,transparent_70%)]" />
      <div className="pointer-events-none absolute inset-0 -z-10 bg-glow" />
        <div className="w-full max-w-sm border border-border p-8 text-center glass-card rounded-xl">
          <h1
            className="text-2xl text-foreground"
            style={{ fontFamily: "var(--font-display, serif)" }}
          >
            Link expired
          </h1>
          <p className="mt-3 text-sm text-muted-foreground leading-relaxed">
            This password reset link is invalid or has expired.
          </p>
          <a
            href="/forgot-password"
            className="mt-6 inline-block text-sm text-foreground border-b border-primary pb-0.5"
          >
            Request a new link
          </a>
        </div>
      </div>
    )
  }

  return (
    <div className="relative flex min-h-screen items-center justify-center px-4">
      <ResetPasswordForm />
    </div>
  )
}
