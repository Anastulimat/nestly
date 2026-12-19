"use client"

import { Label } from "@/components/ui/label"
import { CATEGORY_ICONS } from "@/lib/category-icons"

/** Choix d'une icône de catégorie : grille de boutons radio (le champ envoyé s'appelle `name`). */
export function IconPicker({
  value,
  onChange,
  name = "icon",
}: {
  value: string
  onChange: (icon: string) => void
  name?: string
}) {
  return (
    <div className="grid gap-2">
      <Label>Icône</Label>
      <div className="grid grid-cols-7 gap-1.5" role="radiogroup" aria-label="Icône">
        {Object.entries(CATEGORY_ICONS).map(([iconName, Icon]) => (
          <label key={iconName} className="cursor-pointer" title={iconName}>
            <input
              type="radio"
              name={name}
              value={iconName}
              checked={value === iconName}
              onChange={() => onChange(iconName)}
              className="peer sr-only"
            />
            <span className="peer-checked:bg-accent peer-checked:border-primary peer-focus-visible:ring-ring hover:bg-muted flex size-9 items-center justify-center rounded-lg border border-transparent peer-focus-visible:ring-2">
              <Icon className="size-4" />
            </span>
            <span className="sr-only">{iconName}</span>
          </label>
        ))}
      </div>
    </div>
  )
}
