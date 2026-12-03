"use client"

import { useState } from "react"
import { CATEGORY_ICON_NAMES, CATEGORY_ICONS, FALLBACK_ICON } from "@/lib/category-icons"

/**
 * Grid of radio buttons named "icon", so it works inside a plain server-action
 * form. An empty value means "use the default icon".
 */
export function CategoryIconPicker({ defaultValue }: { defaultValue?: string | null }) {
  const [selected, setSelected] = useState(defaultValue ?? "")

  const options = [
    { name: "", label: "Default", Icon: FALLBACK_ICON },
    ...CATEGORY_ICON_NAMES.map((name) => ({ name, label: name, Icon: CATEGORY_ICONS[name] })),
  ]

  return (
    <fieldset className="space-y-2">
      <legend className="text-sm font-medium">Icon</legend>
      <div className="grid grid-cols-6 gap-2">
        {options.map(({ name, label, Icon }) => {
          const active = selected === name
          return (
            <label
              key={label}
              title={label}
              className={`flex cursor-pointer flex-col items-center gap-1 rounded-md border px-1 py-2 text-[10px] transition-colors focus-within:ring-2 focus-within:ring-primary ${
                active ? "border-primary bg-primary/10 text-foreground" : "text-muted-foreground hover:bg-muted"
              }`}
            >
              <input
                type="radio"
                name="icon"
                value={name}
                checked={active}
                onChange={() => setSelected(name)}
                className="sr-only"
              />
              <Icon className={`h-5 w-5 ${active ? "text-primary" : ""}`} />
              <span className="w-full truncate text-center">{label}</span>
            </label>
          )
        })}
      </div>
    </fieldset>
  )
}
