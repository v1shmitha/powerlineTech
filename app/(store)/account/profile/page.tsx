import { createClient } from "@/engine/lib/supabase/server"
import { prisma } from "@/engine/lib/prisma"
import { redirect } from "next/navigation"
import Link from "next/link"
import { ProfileForm } from "@/engine/components/account/ProfileForm"

export default async function ProfilePage() {
  const supabase = await createClient()
  const { data } = await supabase.auth.getUser()

  if (!data.user) redirect("/login")

  const customer = await prisma.customer.findUnique({
    where: { id: data.user.id },
  })

  if (!customer) redirect("/login")

  return (
    <div className="mx-auto max-w-xl px-6 py-12">
      <div className="flex items-center gap-3 mb-10">
        <Link href="/account" className="text-sm text-muted-foreground hover:text-foreground">
          Account
        </Link>
        <span className="text-muted-foreground/40">/</span>
        <span className="text-sm text-foreground">
          Profile
        </span>
      </div>

      <h1
        className="text-3xl text-foreground mb-8"
        style={{ fontFamily: "var(--font-display)" }}
      >
        Profile Settings
      </h1>

      <ProfileForm customer={customer} />
    </div>
  )
}