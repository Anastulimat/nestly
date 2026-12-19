"use client"

import { useState } from "react"
import { IconPicker } from "@/components/icon-picker"
import { ColorSwatches } from "@/components/color-swatches"
import { CATEGORY_COLORS } from "@/lib/category-icons"

/** Choix d'une icône (champ `icon`) et d'une couleur (champ `color`) dans les formulaires. */
export function IconColorPicker({
  defaultIcon = "tag",
  defaultColor = CATEGORY_COLORS[0],
}: {
  defaultIcon?: string
  defaultColor?: string
}) {
  const [icon, setIcon] = useState(defaultIcon || "tag")
  const [color, setColor] = useState(defaultColor)
  return (
    <>
      <IconPicker value={icon} onChange={setIcon} />
      <ColorSwatches value={color} onChange={setColor} />
    </>
  )
}
