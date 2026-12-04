// Supabase client with the SERVICE-ROLE key. It bypasses row-level security,
// so it must only ever be imported by server code (server actions, route
// handlers, server components). Never import this from a "use client" file.

import { createClient } from "@supabase/supabase-js"

export const REFUND_EVIDENCE_BUCKET = "refund-evidence"

export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY
  if (!url || !key) {
    throw new Error("NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY must be set.")
  }
  return createClient(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  })
}
