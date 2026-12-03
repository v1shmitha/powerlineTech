"use client"

import { useState } from "react"
import { signOut } from "@/engine/api/auth"

export function SignOutButton() {
  const [loading, setLoading] = useState(false)

  async function handleSignOut() {
    if (!confirm("Are you sure you want to sign out?")) return
    setLoading(true)
    await signOut()
  }

  return (
    <button
      type="button"
      onClick={handleSignOut}
      disabled={loading}
      className="text-sm text-muted-foreground hover:text-foreground border-b border-muted-foreground hover:border-primary transition-colors disabled:opacity-50"
    >
      {loading ? "Signing out..." : "Sign Out"}
    </button>
  )
}
