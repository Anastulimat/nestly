"use client"

import { Check } from "lucide-react"
import { useState } from "react"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { CATEGORY_COLORS, COLOR_NAMES } from "@/lib/category-icons"
import { cn } from "@/lib/utils"

const HEX = /^#[0-9a-fA-F]{6}$/

/**
 * Choix d'une couleur (champ `name`, au format #rrggbb) : palette de pastilles, ou couleur sur mesure
 * avec le sélecteur du navigateur ou un code hexadécimal.
 */
export function ColorSwatches({
  value,
  onChange,
  name = "color",
}: {
  value: string
  onChange: (color: string) => void
  name?: string
}) {
  const isCustom = !CATEGORY_COLORS.includes(value)
  // texte en cours de saisie dans le champ hexadécimal (null = on affiche la valeur choisie)
  const [draft, setDraft] = useState<string | null>(null)

  return (
    <div className="grid gap-2">
      <Label>Couleur</Label>
      <input type="hidden" name={name} value={value} />
      <div className="grid grid-cols-8 gap-2" role="radiogroup" aria-label="Couleur">
        {CATEGORY_COLORS.map((c) => (
          <button
            key={c}
            type="button"
            role="radio"
            aria-checked={value === c}
            title={COLOR_NAMES[c] ?? c}
            onClick={() => onChange(c)}
            className={cn(
              "ring-offset-background focus-visible:ring-ring flex size-8 items-center justify-center rounded-full text-white shadow-sm transition-all duration-150 outline-none hover:scale-110 focus-visible:ring-2 focus-visible:ring-offset-2",
              value === c && "scale-110 ring-2 ring-offset-2",
            )}
            style={{ backgroundColor: c, ["--tw-ring-color" as string]: c }}
          >
            <Check
              className={cn("size-4 transition-transform", value === c ? "scale-100" : "scale-0")}
              strokeWidth={3}
              aria-hidden
            />
            <span className="sr-only">{COLOR_NAMES[c] ?? c}</span>
          </button>
        ))}
      </div>
      <div className="flex items-center gap-2">
        <label
          className={cn(
            "ring-offset-background relative flex size-8 shrink-0 cursor-pointer items-center justify-center rounded-full text-white shadow-sm transition-all duration-150 focus-within:ring-2 focus-within:ring-offset-2 hover:scale-110",
            isCustom && "scale-110 ring-2 ring-offset-2",
          )}
          style={{
            background: isCustom
              ? value
              : "conic-gradient(from 0deg, #ef4444, #eab308, #22c55e, #06b6d4, #3b82f6, #a855f7, #ef4444)",
            ["--tw-ring-color" as string]: value,
          }}
          title="Couleur sur mesure"
        >
          <input
            type="color"
            value={HEX.test(value) ? value : "#64748b"}
            onChange={(e) => {
              setDraft(null)
              onChange(e.target.value.toLowerCase())
            }}
            className="absolute inset-0 size-full cursor-pointer opacity-0"
            aria-label="Choisir une couleur sur mesure"
          />
          {isCustom && <Check className="size-4" strokeWidth={3} aria-hidden />}
        </label>
        <Input
          value={draft ?? value}
          onChange={(e) => {
            const raw = e.target.value.trim()
            const text = raw.startsWith("#") || raw === "" ? raw : `#${raw}`
            setDraft(text)
            if (HEX.test(text)) {
              onChange(text.toLowerCase())
              setDraft(null)
            }
          }}
          onBlur={() => setDraft(null)}
          aria-label="Code couleur hexadécimal"
          aria-invalid={draft !== null && !HEX.test(draft)}
          placeholder="#7c3aed"
          maxLength={7}
          spellCheck={false}
          className="h-8 w-28 font-mono text-sm"
        />
        <span className="text-muted-foreground text-xs">Couleur sur mesure</span>
      </div>
    </div>
  )
}
