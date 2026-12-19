"use client"

import { Check } from "lucide-react"
import { Label } from "@/components/ui/label"
import { CATEGORY_COLORS, COLOR_NAMES } from "@/lib/category-icons"

/** Choix d'une couleur (champ `color`) : pastilles avec coche et anneau sur la sélection. */
export function ColorSwatches({
  value,
  onChange,
  name = "color",
}: {
  value: string
  onChange: (color: string) => void
  name?: string
}) {
  // une couleur héritée hors palette reste sélectionnable
  const colors = CATEGORY_COLORS.includes(value) ? CATEGORY_COLORS : [value, ...CATEGORY_COLORS]
  return (
    <div className="grid gap-2">
      <Label>Couleur</Label>
      <div className="grid grid-cols-8 gap-2" role="radiogroup" aria-label="Couleur">
        {colors.map((c) => (
          <label key={c} className="cursor-pointer" title={COLOR_NAMES[c] ?? c}>
            <input
              type="radio"
              name={name}
              value={c}
              checked={value === c}
              onChange={() => onChange(c)}
              className="peer sr-only"
            />
            <span
              className="ring-offset-background peer-focus-visible:ring-ring flex size-8 items-center justify-center rounded-full text-white shadow-sm ring-0 transition-all duration-150 peer-checked:scale-110 peer-checked:ring-2 peer-checked:ring-offset-2 peer-focus-visible:ring-2 peer-focus-visible:ring-offset-2 hover:scale-110 [&>svg]:scale-0 [&>svg]:transition-transform peer-checked:[&>svg]:scale-100"
              style={{ backgroundColor: c, ["--tw-ring-color" as string]: c }}
            >
              <Check className="size-4" strokeWidth={3} aria-hidden />
            </span>
            <span className="sr-only">{COLOR_NAMES[c] ?? c}</span>
          </label>
        ))}
      </div>
    </div>
  )
}
