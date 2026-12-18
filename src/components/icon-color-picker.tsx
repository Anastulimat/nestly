"use client"

import { useState } from "react"
import { Label } from "@/components/ui/label"
import { ColorSwatches } from "@/components/color-swatches"
import { CATEGORY_COLORS, CATEGORY_ICONS } from "@/lib/category-icons"

/** Choix d'une icône (champ `icon`) et d'une couleur (champ `color`) dans les formulaires. */
export function IconColorPicker({
  defaultIcon = "tag",
  defaultColor = CATEGORY_COLORS[0],
}: {
  defaultIcon?: string
  defaultColor?: string
}) {
  const [icon, setIcon] = useState(defaultIcon in CATEGORY_ICONS ? defaultIcon : "tag")
  const [color, setColor] = useState(defaultColor)
  return (
    <>
      <div className="grid gap-2">
        <Label>Icône</Label>
        <div className="grid grid-cols-7 gap-1.5" role="radiogroup" aria-label="Icône">
          {Object.entries(CATEGORY_ICONS).map(([name, Icon]) => (
            <label key={name} className="cursor-pointer" title={name}>
              <input
                type="radio"
                name="icon"
                value={name}
                checked={icon === name}
                onChange={() => setIcon(name)}
                className="peer sr-only"
              />
              <span className="peer-checked:bg-accent peer-checked:border-primary peer-focus-visible:ring-ring hover:bg-muted flex size-9 items-center justify-center rounded-lg border border-transparent peer-focus-visible:ring-2">
                <Icon className="size-4" />
              </span>
              <span className="sr-only">{name}</span>
            </label>
          ))}
        </div>
      </div>
      <ColorSwatches value={color} onChange={setColor} />
    </>
  )
}
