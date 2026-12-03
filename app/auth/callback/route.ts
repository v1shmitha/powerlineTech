import { NextRequest, NextResponse } from "next/server"
import { createClient } from "@/engine/lib/supabase/server"

// Handles Supabase auth email links (password recovery, email confirmation).
// Exchanges the PKCE `code` for a session, then redirects to `next`.
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get("code")
  const next = searchParams.get("next") ?? "/"

  if (code) {
    const supabase = await createClient()
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) {
      return NextResponse.redirect(`${origin}${next}`)
    }
    console.error("auth/callback exchange failed:", error)
  }

  return NextResponse.redirect(`${origin}/login?error=auth-callback-failed`)
}
