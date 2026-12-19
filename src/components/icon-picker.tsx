"use client"

import { Search } from "lucide-react"
import { useMemo, useState } from "react"
import { LucideByName } from "@/components/lucide-lazy"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { CATEGORY_ICONS, CategoryIcon } from "@/lib/category-icons"
import { firstEmoji, isEmoji, LUCIDE_PREFIX } from "@/lib/icon-format"
import { LUCIDE_ICON_NAMES } from "@/lib/lucide-icon-names"
import { cn } from "@/lib/utils"

const QUICK_EMOJIS = [
  "🏠",
  "🛒",
  "🍽️",
  "🚗",
  "⛽",
  "💊",
  "👶",
  "🎮",
  "🎬",
  "🎵",
  "👕",
  "✈️",
  "🏖️",
  "🎁",
  "🎂",
  "🐶",
  "🐱",
  "⚽",
  "🏋️",
  "📚",
  "🎓",
  "☕",
  "🍕",
  "🍷",
  "💇",
  "🧾",
  "💡",
  "📱",
  "💻",
  "🔧",
  "🧹",
  "👨‍👩‍👧",
  "💼",
  "💰",
  "🏦",
  "📈",
  "🪙",
  "🎯",
  "❤️",
  "⭐",
]

const MAX_RESULTS = 56
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]/g, "")

const cell =
  "peer-checked:bg-accent peer-checked:border-primary peer-focus-visible:ring-ring hover:bg-muted flex size-9 items-center justify-center rounded-lg border border-transparent peer-focus-visible:ring-2"

/**
 * Choix d'une icône : les icônes de base, une recherche parmi toute la bibliothèque Lucide, ou un emoji.
 * La valeur choisie est envoyée dans le champ `name` (format décrit dans lib/icon-format.ts).
 */
export function IconPicker({
  value,
  onChange,
  name = "icon",
}: {
  value: string
  onChange: (icon: string) => void
  name?: string
}) {
  const [mode, setMode] = useState<"icons" | "emoji">(isEmoji(value) ? "emoji" : "icons")
  const [query, setQuery] = useState("")
  const [emojiText, setEmojiText] = useState(isEmoji(value) ? value : "")

  const q = norm(query)
  const results = useMemo(
    () => (q ? LUCIDE_ICON_NAMES.filter((n) => norm(n).includes(q)).slice(0, MAX_RESULTS) : []),
    [q],
  )
  // une icône Lucide déjà choisie reste visible dans la grille de base
  const selectedLucide = value.startsWith(LUCIDE_PREFIX) ? value.slice(LUCIDE_PREFIX.length) : null

  return (
    <div className="grid gap-2">
      <div className="flex items-center justify-between gap-2">
        <Label>Icône</Label>
        <CategoryIcon
          name={value}
          color="#64748b"
          className="flex size-6 items-center justify-center rounded-md"
        />
      </div>
      <input type="hidden" name={name} value={value} />
      <div className="bg-muted grid grid-cols-2 gap-1 rounded-lg p-1" role="tablist">
        {(
          [
            ["icons", "Icônes"],
            ["emoji", "Emoji"],
          ] as const
        ).map(([m, label]) => (
          <button
            key={m}
            type="button"
            role="tab"
            aria-selected={mode === m}
            onClick={() => setMode(m)}
            className={cn(
              "rounded-md py-1 text-center text-sm font-medium",
              mode === m ? "bg-background shadow-sm" : "text-muted-foreground",
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {mode === "icons" ? (
        <>
          <div className="relative">
            <Search className="text-muted-foreground absolute top-1/2 left-2.5 size-4 -translate-y-1/2" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Rechercher parmi 2 000 icônes (en anglais : dog, bank…)"
              aria-label="Rechercher une icône"
              className="pl-8"
            />
          </div>
          <Panel>
            {q && results.length === 0 ? (
              <p className="text-muted-foreground p-1 text-sm">Aucune icône trouvée.</p>
            ) : (
              <div className="grid grid-cols-7 gap-1.5" role="radiogroup" aria-label="Icône">
                {q
                  ? results.map((n) => (
                      <IconButton
                        key={n}
                        title={n}
                        checked={value === LUCIDE_PREFIX + n}
                        onSelect={() => onChange(LUCIDE_PREFIX + n)}
                      >
                        <LucideByName name={n} className="size-4" />
                      </IconButton>
                    ))
                  : [
                      ...(selectedLucide
                        ? [
                            <IconButton
                              key={value}
                              title={selectedLucide}
                              checked
                              onSelect={() => {}}
                            >
                              <LucideByName name={selectedLucide} className="size-4" />
                            </IconButton>,
                          ]
                        : []),
                      ...Object.entries(CATEGORY_ICONS).map(([key, Icon]) => (
                        <IconButton
                          key={key}
                          title={key}
                          checked={value === key}
                          onSelect={() => onChange(key)}
                        >
                          <Icon className="size-4" />
                        </IconButton>
                      )),
                    ]}
              </div>
            )}
          </Panel>
        </>
      ) : (
        <>
          <Input
            value={emojiText}
            onChange={(e) => {
              setEmojiText(e.target.value)
              const emoji = firstEmoji(e.target.value)
              if (emoji) onChange(emoji)
            }}
            placeholder="Collez ou tapez un emoji (Windows : touche Windows + .)"
            aria-label="Emoji"
          />
          <Panel>
            <div
              className="grid grid-cols-8 gap-1.5"
              role="radiogroup"
              aria-label="Emojis courants"
            >
              {QUICK_EMOJIS.map((e) => (
                <IconButton
                  key={e}
                  title={e}
                  checked={value === e}
                  onSelect={() => {
                    setEmojiText(e)
                    onChange(e)
                  }}
                >
                  <span className="text-base leading-none">{e}</span>
                </IconButton>
              ))}
            </div>
          </Panel>
        </>
      )}
    </div>
  )
}

/**
 * Zone de hauteur fixe (5 rangées d'icônes) : le contenu défile à l'intérieur, de sorte que le dialogue
 * garde la même taille quand on cherche, change d'onglet ou qu'il n'y a aucun résultat.
 */
function Panel({ children }: { children: React.ReactNode }) {
  return <div className="h-52 overflow-y-auto p-0.5">{children}</div>
}

function IconButton({
  title,
  checked,
  onSelect,
  children,
}: {
  title: string
  checked: boolean
  onSelect: () => void
  children: React.ReactNode
}) {
  return (
    <label className="cursor-pointer" title={title}>
      <input
        type="radio"
        checked={checked}
        onChange={onSelect}
        className="peer sr-only"
        aria-label={title}
      />
      <span className={cell}>{children}</span>
    </label>
  )
}
