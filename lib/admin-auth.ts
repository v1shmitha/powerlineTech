import { redirect } from "next/navigation"
import { prisma } from "@/engine/lib/prisma"
import { createClient } from "@/engine/lib/supabase/server"

/**
 * app/admin/layout.tsx guards the admin *pages*, but server actions are
 * separate POST endpoints that can be invoked directly, so every admin
 * action must check the caller's role itself.
 *
 * Deliberately NOT a "use server" module: anything exported from one becomes
 * a publicly callable action.
 */
async function getAdminStatus(): Promise<"admin" | "not-admin" | "signed-out"> {
  const supabase = await createClient()
  const { data } = await supabase.auth.getUser()
  if (!data.user) return "signed-out"
  const customer = await prisma.customer.findUnique({
    where: { id: data.user.id },
    select: { role: true },
  })
  return customer?.role === "ADMIN" ? "admin" : "not-admin"
}

export async function isAdmin(): Promise<boolean> {
  return (await getAdminStatus()) === "admin"
}

/**
 * For form actions that don't return a result. No session (e.g. it expired
 * mid-edit) → /login, so the admin knows to sign back in; signed in without
 * the ADMIN role → /, matching the admin layout. Call it before any
 * try/catch — redirect() works by throwing.
 */
export async function requireAdmin(): Promise<void> {
  const status = await getAdminStatus()
  if (status === "signed-out") redirect("/login")
  if (status === "not-admin") redirect("/")
}
