"use client"

import { createAddress } from "@/engine/api/addresses"

const sriLankaDistricts = [
  "Ampara", "Anuradhapura", "Badulla", "Batticaloa", "Colombo",
  "Galle", "Gampaha", "Hambantota", "Jaffna", "Kalutara",
  "Kandy", "Kegalle", "Kilinochchi", "Kurunegala", "Mannar",
  "Matale", "Matara", "Monaragala", "Mullaitivu", "Nuwara Eliya",
  "Polonnaruwa", "Puttalam", "Ratnapura", "Trincomalee", "Vavuniya",
]

const sriLankaProvinces = [
  "Central", "Eastern", "North Central", "Northern",
  "North Western", "Sabaragamuwa", "Southern", "Uva", "Western",
]

export function AddressForm() {
  return (
    <form action={createAddress} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label className="text-xs text-muted-foreground">
            Label (optional)
          </label>
          <input
            name="label"
            placeholder="Home, Office..."
            className="w-full border border-border px-3 py-2.5 text-sm focus:border-primary focus:ring-2 focus:ring-primary/25 outline-none transition-colors rounded-lg"
          />
        </div>
        <div className="space-y-1.5">
          <label className="text-xs text-muted-foreground">
            Full Name
          </label>
          <input
            name="fullName"
            required
            className="w-full border border-border px-3 py-2.5 text-sm focus:border-primary focus:ring-2 focus:ring-primary/25 outline-none transition-colors rounded-lg"
          />
        </div>
      </div>

      <div className="space-y-1.5">
        <label className="text-xs text-muted-foreground">
          Phone
        </label>
        <input
          name="phone"
          required
          className="w-full border border-border px-3 py-2.5 text-sm focus:border-primary focus:ring-2 focus:ring-primary/25 outline-none transition-colors rounded-lg"
        />
      </div>

      <div className="space-y-1.5">
        <label className="text-xs text-muted-foreground">
          Address Line 1
        </label>
        <input
          name="addressLine1"
          required
          className="w-full border border-border px-3 py-2.5 text-sm focus:border-primary focus:ring-2 focus:ring-primary/25 outline-none transition-colors rounded-lg"
        />
      </div>

      <div className="space-y-1.5">
        <label className="text-xs text-muted-foreground">
          Address Line 2 (optional)
        </label>
        <input
          name="addressLine2"
          className="w-full border border-border px-3 py-2.5 text-sm focus:border-primary focus:ring-2 focus:ring-primary/25 outline-none transition-colors rounded-lg"
        />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label className="text-xs text-muted-foreground">
            City
          </label>
          <input
            name="city"
            required
            className="w-full border border-border px-3 py-2.5 text-sm focus:border-primary focus:ring-2 focus:ring-primary/25 outline-none transition-colors rounded-lg"
          />
        </div>
        <div className="space-y-1.5">
          <label className="text-xs text-muted-foreground">
            Postal Code
          </label>
          <input
            name="postalCode"
            className="w-full border border-border px-3 py-2.5 text-sm focus:border-primary focus:ring-2 focus:ring-primary/25 outline-none transition-colors rounded-lg"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <label className="text-xs text-muted-foreground">
            District
          </label>
          <select
            name="district"
            required
            className="w-full border border-border px-3 py-2.5 text-sm focus:border-primary focus:ring-2 focus:ring-primary/25 outline-none transition-colors bg-card rounded-lg"
          >
            <option value="">Select district</option>
            {sriLankaDistricts.map((d) => (
              <option key={d} value={d}>{d}</option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <label className="text-xs text-muted-foreground">
            Province
          </label>
          <select
            name="province"
            required
            className="w-full border border-border px-3 py-2.5 text-sm focus:border-primary focus:ring-2 focus:ring-primary/25 outline-none transition-colors bg-card rounded-lg"
          >
            <option value="">Select province</option>
            {sriLankaProvinces.map((p) => (
              <option key={p} value={p}>{p}</option>
            ))}
          </select>
        </div>
      </div>

      <label className="flex items-center gap-2 text-sm text-foreground cursor-pointer">
        <input type="checkbox" name="isDefault" className="accent-primary" />
        Set as default address
      </label>

      <button
        type="submit"
        className="w-full bg-primary text-primary-foreground py-3 text-sm font-semibold hover:bg-primary/85 transition-colors rounded-lg"
      >
        Save Address
      </button>
    </form>
  )
}