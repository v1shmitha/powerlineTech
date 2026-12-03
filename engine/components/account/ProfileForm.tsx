"use client"

import { useState } from "react"
import { toast } from "sonner"
import { updateProfile } from "@/engine/api/account"

type ProfileFields = {
  firstName: string
  lastName: string
  phone: string
}

export function ProfileForm({
  customer,
}: {
  customer: { firstName: string; lastName: string; email: string; phone: string | null }
}) {
  const initial: ProfileFields = {
    firstName: customer.firstName,
    lastName: customer.lastName,
    phone: customer.phone ?? "",
  }

  const [fields, setFields] = useState(initial)
  // Tracks the last successfully-saved values, so the button re-disables
  // after a save instead of staying enabled until the next page load.
  const [saved, setSaved] = useState(initial)
  const [saving, setSaving] = useState(false)

  const isDirty =
    fields.firstName !== saved.firstName ||
    fields.lastName !== saved.lastName ||
    fields.phone !== saved.phone

  async function handleSubmit(formData: FormData) {
    setSaving(true)
    const result = await updateProfile(formData)
    setSaving(false)

    if (result?.error) {
      toast.error(result.error)
    } else {
      toast.success("Profile updated")
      setSaved(fields)
    }
  }

  return (
    <form action={handleSubmit} className="space-y-5">
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <label htmlFor="firstName" className="text-xs text-muted-foreground">
            First Name
          </label>
          <input
            id="firstName"
            name="firstName"
            value={fields.firstName}
            onChange={(e) => setFields((f) => ({ ...f, firstName: e.target.value }))}
            required
            className="w-full border border-border px-3 py-2.5 text-sm text-foreground focus:border-primary focus:ring-2 focus:ring-primary/25 outline-none transition-colors rounded-lg"
          />
        </div>
        <div className="space-y-2">
          <label htmlFor="lastName" className="text-xs text-muted-foreground">
            Last Name
          </label>
          <input
            id="lastName"
            name="lastName"
            value={fields.lastName}
            onChange={(e) => setFields((f) => ({ ...f, lastName: e.target.value }))}
            required
            className="w-full border border-border px-3 py-2.5 text-sm text-foreground focus:border-primary focus:ring-2 focus:ring-primary/25 outline-none transition-colors rounded-lg"
          />
        </div>
      </div>

      <div className="space-y-2">
        <label className="text-xs text-muted-foreground">
          Email
        </label>
        <input
          value={customer.email}
          disabled
          className="w-full border border-border px-3 py-2.5 text-sm text-muted-foreground bg-muted cursor-not-allowed rounded-lg"
        />
        <p className="text-xs text-muted-foreground">
          Email cannot be changed.
        </p>
      </div>

      <div className="space-y-2">
        <label htmlFor="phone" className="text-xs text-muted-foreground">
          Phone
        </label>
        <input
          id="phone"
          name="phone"
          value={fields.phone}
          onChange={(e) => setFields((f) => ({ ...f, phone: e.target.value }))}
          className="w-full border border-border px-3 py-2.5 text-sm text-foreground focus:border-primary focus:ring-2 focus:ring-primary/25 outline-none transition-colors rounded-lg"
        />
      </div>

      <button
        type="submit"
        disabled={saving || !isDirty}
        aria-busy={saving}
        className="w-full bg-primary text-primary-foreground py-3 text-sm font-semibold hover:bg-primary/85 transition-colors disabled:opacity-50 disabled:cursor-not-allowed rounded-lg"
      >
        {saving ? "Saving..." : "Save Changes"}
      </button>
    </form>
  )
}
