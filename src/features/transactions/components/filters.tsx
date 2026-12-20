"use client"

import { RotateCcw, Search, SlidersHorizontal, X } from "lucide-react"
import { usePathname, useRouter, useSearchParams } from "next/navigation"
import { useRef, useState, useTransition } from "react"
import { DatePicker } from "@/components/date-picker"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { ColorDot, SelectInput } from "@/components/select-input"
import { CategoryIcon } from "@/lib/category-icons"
import { cn } from "@/lib/utils"

type Opt = { id: string; name: string; color?: string | null; icon?: string | null }

const TYPES = [
  { value: "", label: "Tout" },
  { value: "EXPENSE", label: "Dépenses" },
  { value: "INCOME", label: "Revenus" },
  { value: "TRANSFER", label: "Virements" },
]

const VISIBILITY = [
  { value: "", label: "Tous les comptes", muted: true },
  { value: "shared", label: "Comptes communs" },
  { value: "private", label: "Comptes privés" },
]

const iso = (d: Date) => d.toLocaleDateString("sv-SE")
const PRESETS = [
  {
    key: "month",
    label: "Ce mois",
    range: (n: Date) => [
      new Date(n.getFullYear(), n.getMonth(), 1),
      new Date(n.getFullYear(), n.getMonth() + 1, 0),
    ],
  },
  {
    key: "last",
    label: "Mois dernier",
    range: (n: Date) => [
      new Date(n.getFullYear(), n.getMonth() - 1, 1),
      new Date(n.getFullYear(), n.getMonth(), 0),
    ],
  },
  {
    key: "3m",
    label: "3 derniers mois",
    range: (n: Date) => [
      new Date(n.getFullYear(), n.getMonth() - 2, 1),
      new Date(n.getFullYear(), n.getMonth() + 1, 0),
    ],
  },
  {
    key: "year",
    label: "Cette année",
    range: (n: Date) => [new Date(n.getFullYear(), 0, 1), new Date(n.getFullYear(), 11, 31)],
  },
]
const presetRange = (key: string) => {
  const [a, b] = PRESETS.find((p) => p.key === key)!.range(new Date())
  return { from: iso(a), to: iso(b) }
}
const fmtDate = (s: string) => new Date(s + "T00:00:00").toLocaleDateString("fr-FR")

export function TransactionFilters({
  accounts,
  categories,
  members,
}: {
  accounts: Opt[]
  categories: Opt[]
  members: Opt[]
}) {
  const router = useRouter()
  const pathname = usePathname()
  const sp = useSearchParams()
  const [pending, start] = useTransition()
  const [open, setOpen] = useState(false)
  const [resetKey, setResetKey] = useState(0)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)

  const get = (k: string) => sp.get(k) ?? ""
  const apply = (updates: Record<string, string>) => {
    const next = new URLSearchParams(sp.toString())
    for (const [k, v] of Object.entries(updates)) {
      if (v) next.set(k, v)
      else next.delete(k)
    }
    next.delete("page")
    start(() => router.replace(`${pathname}?${next.toString()}`, { scroll: false }))
  }
  const from = get("from"),
    to = get("to")
  const activePreset = PRESETS.find((p) => {
    const r = presetRange(p.key)
    return r.from === from && r.to === to
  })?.key
  const name = (list: Opt[], id: string) => list.find((o) => o.id === id)?.name ?? "?"

  const chips: { id: string; label: string; clear: Record<string, string> }[] = []
  if (get("account"))
    chips.push({ id: "account", label: name(accounts, get("account")), clear: { account: "" } })
  if (get("category"))
    chips.push({
      id: "category",
      label: get("category") === "none" ? "Sans catégorie" : name(categories, get("category")),
      clear: { category: "" },
    })
  if (get("visibility"))
    chips.push({
      id: "visibility",
      label: VISIBILITY.find((v) => v.value === get("visibility"))?.label ?? get("visibility"),
      clear: { visibility: "" },
    })
  if (get("member"))
    chips.push({ id: "member", label: name(members, get("member")), clear: { member: "" } })
  if (get("tag")) chips.push({ id: "tag", label: `#${get("tag")}`, clear: { tag: "" } })
  if (from || to) {
    const label = activePreset
      ? PRESETS.find((p) => p.key === activePreset)!.label
      : from && to
        ? `${fmtDate(from)} → ${fmtDate(to)}`
        : from
          ? `Depuis le ${fmtDate(from)}`
          : `Jusqu'au ${fmtDate(to)}`
    chips.push({ id: "period", label, clear: { from: "", to: "" } })
  }
  if (get("q")) chips.unshift({ id: "q", label: `« ${get("q")} »`, clear: { q: "" } })
  if (get("type"))
    chips.unshift({
      id: "type",
      label: TYPES.find((t) => t.value === get("type"))?.label ?? get("type"),
      clear: { type: "" },
    })
  const anyActive = chips.length > 0
  const clearAll = () => {
    setResetKey((k) => k + 1)
    start(() => router.replace(pathname, { scroll: false }))
  }

  return (
    <div className="grid gap-3" aria-busy={pending}>
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-56 flex-1">
          <Search className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" />
          <Input
            type="search"
            placeholder="Rechercher une description ou une note…"
            aria-label="Rechercher"
            key={resetKey}
            className="pl-9"
            defaultValue={get("q")}
            onChange={(e) => {
              clearTimeout(timer.current)
              const v = e.target.value
              timer.current = setTimeout(() => apply({ q: v }), 350)
            }}
          />
        </div>
        <div
          className="bg-muted flex rounded-lg p-1"
          role="radiogroup"
          aria-label="Type d'opération"
        >
          {TYPES.map((t) => (
            <button
              key={t.value}
              type="button"
              role="radio"
              aria-checked={get("type") === t.value}
              onClick={() => apply({ type: t.value })}
              className={cn(
                "rounded-md px-3 py-1 text-sm font-medium transition",
                get("type") === t.value
                  ? "bg-background shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {t.label}
            </button>
          ))}
        </div>
        <Button
          variant={open ? "secondary" : "outline"}
          aria-expanded={open}
          aria-controls="filters-panel"
          onClick={() => setOpen((o) => !o)}
        >
          <SlidersHorizontal className="size-4" /> Filtres
          {chips.length > 0 && (
            <span className="bg-primary text-primary-foreground ml-1 flex size-5 items-center justify-center rounded-full text-xs">
              {chips.length}
            </span>
          )}
        </Button>
      </div>

      <div id="filters-panel" hidden={!open} className="bg-card grid gap-4 rounded-xl border p-4">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div className="grid gap-1.5">
            <Label htmlFor="f-visibility">Visibilité</Label>
            <SelectInput
              id="f-visibility"
              value={get("visibility")}
              onValueChange={(v) => apply({ visibility: v })}
              options={VISIBILITY}
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="f-account">Compte</Label>
            <SelectInput
              id="f-account"
              value={get("account")}
              onValueChange={(v) => apply({ account: v })}
              options={[
                { value: "", label: "Tous les comptes", muted: true },
                ...accounts.map((a) => ({
                  value: a.id,
                  label: a.name,
                  icon: <ColorDot color={a.color} />,
                })),
              ]}
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="f-category">Catégorie</Label>
            <SelectInput
              id="f-category"
              value={get("category")}
              onValueChange={(v) => apply({ category: v })}
              options={[
                { value: "", label: "Toutes les catégories", muted: true },
                { value: "none", label: "Sans catégorie", muted: true },
                ...categories.map((c) => ({
                  value: c.id,
                  label: c.name,
                  icon: (
                    <CategoryIcon
                      name={c.icon}
                      color={c.color}
                      className="flex size-6 items-center justify-center rounded-md [&_svg]:size-3.5"
                    />
                  ),
                })),
              ]}
            />
          </div>
          <div className="grid gap-1.5">
            <Label htmlFor="f-member">Membre</Label>
            <SelectInput
              id="f-member"
              value={get("member")}
              onValueChange={(v) => apply({ member: v })}
              options={[
                { value: "", label: "Tous les membres", muted: true },
                ...members.map((m) => ({ value: m.id, label: m.name })),
              ]}
            />
          </div>
        </div>
        <div className="grid gap-2">
          <span className="text-sm font-medium">Période</span>
          <div className="flex flex-wrap items-center gap-2">
            {PRESETS.map((p) => (
              <Button
                key={p.key}
                size="sm"
                variant={activePreset === p.key ? "default" : "outline"}
                onClick={() =>
                  apply(activePreset === p.key ? { from: "", to: "" } : presetRange(p.key))
                }
              >
                {p.label}
              </Button>
            ))}
            <span className="text-muted-foreground mx-1 hidden text-sm sm:inline">ou</span>
            <DatePicker
              className="w-40"
              aria-label="Date de début"
              placeholder="Début"
              value={get("from")}
              onValueChange={(v) => apply({ from: v })}
            />
            <span className="text-muted-foreground text-sm">→</span>
            <DatePicker
              className="w-40"
              aria-label="Date de fin"
              placeholder="Fin"
              value={get("to")}
              onValueChange={(v) => apply({ to: v })}
            />
          </div>
        </div>
      </div>

      {/* repliée quand aucun filtre n'est actif : la zone s'ouvre en douceur, sans décaler la page d'un coup */}
      <div
        className={cn(
          "grid transition-[grid-template-rows,margin] duration-200",
          anyActive ? "grid-rows-[1fr]" : "-mb-3 grid-rows-[0fr]",
        )}
        inert={!anyActive}
      >
        <div className="overflow-hidden">
          <div className="flex flex-wrap items-center gap-2" aria-label="Filtres actifs">
            <span className="text-muted-foreground text-sm">Filtres actifs :</span>
            {chips.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => {
                  if (c.id === "q") setResetKey((k) => k + 1)
                  apply(c.clear)
                }}
                aria-label={`Retirer le filtre ${c.label}`}
                className="bg-accent text-accent-foreground hover:bg-accent/70 inline-flex items-center gap-1.5 rounded-full py-1 pr-2 pl-3 text-sm transition-colors"
              >
                {c.label}
                <X className="size-3.5 opacity-70" />
              </button>
            ))}
            <button
              type="button"
              onClick={clearAll}
              className="text-muted-foreground hover:text-foreground ml-auto inline-flex items-center gap-1.5 text-sm underline-offset-4 hover:underline"
            >
              <RotateCcw className="size-3.5" /> Réinitialiser les filtres
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
