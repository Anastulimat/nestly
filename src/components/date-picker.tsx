"use client"

import { useState } from "react"
import { Popover } from "@base-ui/react/popover"
import { CalendarDays, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight } from "lucide-react"
import { cn } from "@/lib/utils"

const MONTHS = [
  "janvier",
  "février",
  "mars",
  "avril",
  "mai",
  "juin",
  "juillet",
  "août",
  "septembre",
  "octobre",
  "novembre",
  "décembre",
]
const SHORT = [
  "janv.",
  "févr.",
  "mars",
  "avr.",
  "mai",
  "juin",
  "juil.",
  "août",
  "sept.",
  "oct.",
  "nov.",
  "déc.",
]
const WEEKDAYS = ["lun.", "mar.", "mer.", "jeu.", "ven.", "sam.", "dim."]

const pad = (n: number) => String(n).padStart(2, "0")
const toKey = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`
const KEY = /^(\d{4})-(\d{2})-(\d{2})$/

function parse(v: string) {
  const m = KEY.exec(v)
  return m ? { y: +m[1], m: +m[2] - 1, d: +m[3] } : null
}

function label(v: string) {
  const p = parse(v)
  return p ? `${p.d} ${SHORT[p.m]} ${p.y}` : ""
}

function localToday() {
  const n = new Date()
  return toKey(n.getFullYear(), n.getMonth(), n.getDate())
}

type Props = {
  name?: string
  id?: string
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  /** Si faux, un bouton « Effacer » permet de vider la date. */
  required?: boolean
  invalid?: boolean
  placeholder?: string
  className?: string
  "aria-label"?: string
}

/** Sélecteur de date au style du thème (remplace <input type="date">) ; valeur « AAAA-MM-JJ » via `name`. */
export function DatePicker({
  name,
  id,
  value,
  defaultValue = "",
  onValueChange,
  required,
  invalid,
  placeholder = "Choisir une date",
  className,
  "aria-label": ariaLabel,
}: Props) {
  const [inner, setInner] = useState(defaultValue)
  const current = value ?? inner
  const [open, setOpen] = useState(false)
  const [view, setView] = useState({ y: 0, m: 0 })

  function set(v: string) {
    if (value === undefined) setInner(v)
    onValueChange?.(v)
  }

  function onOpenChange(next: boolean) {
    if (next) {
      const p = parse(current) ?? parse(localToday())!
      setView({ y: p.y, m: p.m })
    }
    setOpen(next)
  }

  const shift = (months: number) =>
    setView(({ y, m }) => {
      const t = y * 12 + m + months
      return { y: Math.floor(t / 12), m: ((t % 12) + 12) % 12 }
    })

  // grille de 6 semaines, lundi en premier (calcul UTC : pas de décalage de fuseau)
  const first = new Date(Date.UTC(view.y, view.m, 1))
  const offset = (first.getUTCDay() + 6) % 7
  const cells = Array.from({ length: 42 }, (_, i) => {
    const d = new Date(Date.UTC(view.y, view.m, 1 - offset + i))
    return {
      key: toKey(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()),
      day: d.getUTCDate(),
      outside: d.getUTCMonth() !== view.m,
    }
  })
  const today = open ? localToday() : ""

  return (
    <Popover.Root open={open} onOpenChange={onOpenChange}>
      {name && <input type="hidden" name={name} value={current} />}
      <Popover.Trigger
        id={id}
        aria-label={ariaLabel}
        aria-invalid={invalid || undefined}
        className={cn(
          "border-input bg-background hover:border-ring/60 focus-visible:border-ring focus-visible:ring-ring/50 aria-invalid:border-destructive aria-invalid:ring-destructive/20 data-popup-open:border-ring data-popup-open:ring-ring/30 dark:bg-input/30 flex h-9 w-full cursor-pointer items-center gap-2 rounded-lg border px-3 text-left text-sm whitespace-nowrap transition-colors outline-none focus-visible:ring-3 aria-invalid:ring-3 data-popup-open:ring-3",
          className,
        )}
      >
        <CalendarDays className="text-muted-foreground size-4 shrink-0" aria-hidden />
        <span className={cn("truncate", !current && "text-muted-foreground")}>
          {current ? label(current) : placeholder}
        </span>
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner side="bottom" align="start" sideOffset={6} className="isolate z-[60]">
          <Popover.Popup
            aria-label="Choisir une date"
            className="bg-popover text-popover-foreground ring-foreground/10 data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95 w-72 origin-(--transform-origin) rounded-xl p-3 shadow-lg ring-1 duration-100 outline-none"
          >
            <div className="mb-2 flex items-center gap-1">
              <NavButton label="Année précédente" onClick={() => shift(-12)}>
                <ChevronsLeft />
              </NavButton>
              <NavButton label="Mois précédent" onClick={() => shift(-1)}>
                <ChevronLeft />
              </NavButton>
              <p className="flex-1 text-center text-sm font-medium capitalize" aria-live="polite">
                {MONTHS[view.m]} {view.y}
              </p>
              <NavButton label="Mois suivant" onClick={() => shift(1)}>
                <ChevronRight />
              </NavButton>
              <NavButton label="Année suivante" onClick={() => shift(12)}>
                <ChevronsRight />
              </NavButton>
            </div>
            <div className="grid grid-cols-7 text-center">
              {WEEKDAYS.map((w) => (
                <span key={w} className="text-muted-foreground py-1 text-xs">
                  {w}
                </span>
              ))}
              {cells.map((c) => {
                const selected = c.key === current
                return (
                  <button
                    key={c.key}
                    type="button"
                    aria-pressed={selected}
                    aria-label={label(c.key)}
                    onClick={() => {
                      set(c.key)
                      setOpen(false)
                    }}
                    className={cn(
                      "hover:bg-muted focus-visible:ring-ring mx-auto flex size-9 items-center justify-center rounded-lg text-sm transition-colors outline-none focus-visible:ring-2",
                      c.outside && "text-muted-foreground/50",
                      c.key === today &&
                        !selected &&
                        "text-primary border-primary/40 border font-semibold",
                      selected &&
                        "bg-primary text-primary-foreground hover:bg-primary font-semibold shadow-sm",
                    )}
                  >
                    {c.day}
                  </button>
                )
              })}
            </div>
            <div className="mt-2 flex items-center justify-between border-t pt-2">
              <button
                type="button"
                className="text-primary hover:bg-muted rounded-md px-2 py-1 text-xs font-medium"
                onClick={() => {
                  set(localToday())
                  setOpen(false)
                }}
              >
                Aujourd&apos;hui
              </button>
              {!required && current && (
                <button
                  type="button"
                  className="text-muted-foreground hover:bg-muted rounded-md px-2 py-1 text-xs font-medium"
                  onClick={() => {
                    set("")
                    setOpen(false)
                  }}
                >
                  Effacer
                </button>
              )}
            </div>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  )
}

function NavButton({
  label,
  onClick,
  children,
}: {
  label: string
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:ring-ring flex size-7 items-center justify-center rounded-md outline-none focus-visible:ring-2 [&_svg]:size-4"
    >
      {children}
    </button>
  )
}
