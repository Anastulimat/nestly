"use client"

import { Check } from "lucide-react"
import { useTheme } from "next-themes"
import { useOptimistic, useSyncExternalStore, useTransition, type ReactNode } from "react"
import { setContentWidthAction } from "@/features/preferences/actions"
import { cn } from "@/lib/utils"

/** Maquette miniature de l'application, aux couleurs d'un thème (couleurs fixes : c'est un aperçu). */
function MiniApp({ dark }: { dark: boolean }) {
  const c = dark
    ? {
        bg: "bg-zinc-900",
        side: "bg-zinc-800 border-zinc-700",
        card: "bg-zinc-800 border-zinc-700",
        line: "bg-zinc-600",
        accent: "bg-indigo-400",
      }
    : {
        bg: "bg-zinc-50",
        side: "bg-white border-zinc-200",
        card: "bg-white border-zinc-200",
        line: "bg-zinc-200",
        accent: "bg-indigo-500",
      }
  return (
    <div className={cn("flex h-full w-full", c.bg)}>
      <div className={cn("grid w-1/5 content-start gap-1.5 border-r p-2", c.side)}>
        <span className={cn("h-1.5 w-3/4 rounded-full", c.accent)} />
        <span className={cn("h-1.5 rounded-full", c.line)} />
        <span className={cn("h-1.5 rounded-full", c.line)} />
        <span className={cn("h-1.5 w-2/3 rounded-full", c.line)} />
      </div>
      <div className="grid flex-1 content-start gap-2 p-3">
        <span className={cn("h-2 w-1/3 rounded-full", c.line)} />
        <div className="grid grid-cols-2 gap-2">
          {[0, 1].map((i) => (
            <div key={i} className={cn("grid gap-1.5 rounded-md border p-2", c.card)}>
              <span className={cn("h-1.5 w-1/2 rounded-full", c.line)} />
              <span className={cn("h-2.5 w-3/4 rounded-full", i ? c.line : c.accent)} />
            </div>
          ))}
        </div>
        <div className={cn("grid gap-1.5 rounded-md border p-2", c.card)}>
          <span className={cn("h-1.5 w-full rounded-full", c.line)} />
          <span className={cn("h-1.5 w-5/6 rounded-full", c.line)} />
        </div>
      </div>
    </div>
  )
}

function ThemePreview({ mode }: { mode: "light" | "dark" | "system" }) {
  if (mode !== "system") return <MiniApp dark={mode === "dark"} />
  return (
    <div className="relative h-full w-full">
      <MiniApp dark={false} />
      <div className="absolute inset-0" style={{ clipPath: "inset(0 0 0 50%)" }}>
        <MiniApp dark />
      </div>
    </div>
  )
}

/** Schéma d'une page : colonne centrée ou étalée sur toute la largeur. */
function WidthPreview({ full }: { full: boolean }) {
  return (
    <div className="bg-muted/60 flex h-full w-full">
      <div className="bg-card grid w-1/5 content-start gap-1.5 border-r p-2">
        <span className="bg-primary h-1.5 w-3/4 rounded-full" />
        <span className="bg-border h-1.5 rounded-full" />
        <span className="bg-border h-1.5 rounded-full" />
      </div>
      <div className="flex-1 p-3">
        <div className={cn("grid gap-2", full ? "w-full" : "mx-auto w-3/5")}>
          <span className="bg-border h-2 w-1/3 rounded-full" />
          <div className="bg-card grid gap-1.5 rounded-md border p-2">
            <span className="bg-border h-1.5 w-full rounded-full" />
            <span className="bg-border h-1.5 w-5/6 rounded-full" />
            <span className="bg-border h-1.5 w-2/3 rounded-full" />
          </div>
          <div className="bg-card grid gap-1.5 rounded-md border p-2">
            <span className="bg-border h-1.5 w-full rounded-full" />
            <span className="bg-border h-1.5 w-3/4 rounded-full" />
          </div>
        </div>
      </div>
    </div>
  )
}

type Choice<T extends string> = { value: T; label: string; hint: string; preview: ReactNode }

function Choices<T extends string>({
  title,
  description,
  value,
  options,
  onChange,
  columns,
}: {
  title: string
  description: string
  value: T | undefined
  options: Choice<T>[]
  onChange: (v: T) => void
  columns: string
}) {
  return (
    <fieldset className="grid gap-4">
      <legend className="grid gap-0.5">
        <span className="text-base font-semibold tracking-tight">{title}</span>
        <span className="text-muted-foreground text-sm font-normal">{description}</span>
      </legend>
      <div className={cn("mt-4 grid gap-4", columns)}>
        {options.map((o) => {
          const active = value === o.value
          return (
            <button
              key={o.value}
              type="button"
              aria-pressed={active}
              onClick={() => onChange(o.value)}
              className={cn(
                "group grid gap-3 rounded-2xl p-2 text-left transition",
                active
                  ? "bg-primary/5 ring-primary ring-2"
                  : "ring-border hover:bg-muted/50 ring-1",
              )}
            >
              <span
                aria-hidden
                className="border-border relative block aspect-[16/9] overflow-hidden rounded-xl border"
              >
                {o.preview}
              </span>
              <span className="flex items-center justify-between gap-3 px-1 pb-1">
                <span className="grid gap-0.5">
                  <span className="text-sm font-medium">{o.label}</span>
                  <span className="text-muted-foreground text-xs">{o.hint}</span>
                </span>
                <span
                  aria-hidden
                  className={cn(
                    "flex size-5 shrink-0 items-center justify-center rounded-full border transition",
                    active
                      ? "border-primary bg-primary text-primary-foreground"
                      : "border-border group-hover:border-foreground/30",
                  )}
                >
                  {active && <Check className="size-3" />}
                </span>
              </span>
            </button>
          )
        })}
      </div>
    </fieldset>
  )
}

const noSubscribe = () => () => {}

/** Thème et largeur de page : mêmes réglages que les boutons de la barre du haut, avec un aperçu. */
export function AppearanceSettings({ fullWidth }: { fullWidth: boolean }) {
  const { theme, setTheme } = useTheme()
  // le thème n'est connu que côté navigateur : on évite d'afficher un choix faux au premier rendu
  const mounted = useSyncExternalStore(
    noSubscribe,
    () => true,
    () => false,
  )
  const [, start] = useTransition()
  const [full, setFull] = useOptimistic(fullWidth)

  return (
    <div className="grid gap-10">
      <Choices
        title="Thème"
        description="Les couleurs de l'application."
        columns="sm:grid-cols-2 xl:grid-cols-3"
        value={mounted ? (theme ?? "system") : undefined}
        onChange={setTheme}
        options={[
          {
            value: "light",
            label: "Clair",
            hint: "Lumineux, comme du papier",
            preview: <ThemePreview mode="light" />,
          },
          {
            value: "dark",
            label: "Sombre",
            hint: "Doux pour les yeux le soir",
            preview: <ThemePreview mode="dark" />,
          },
          {
            value: "system",
            label: "Automatique",
            hint: "Suit votre appareil",
            preview: <ThemePreview mode="system" />,
          },
        ]}
      />
      <div className="border-t" />
      <Choices
        title="Largeur de la page"
        description="La place prise par le contenu à l'écran."
        columns="sm:grid-cols-2"
        value={full ? "full" : "boxed"}
        onChange={(v) =>
          start(async () => {
            setFull(v === "full")
            await setContentWidthAction(v)
          })
        }
        options={[
          {
            value: "boxed",
            label: "Centrée",
            hint: "Confortable à lire",
            preview: <WidthPreview full={false} />,
          },
          {
            value: "full",
            label: "Pleine largeur",
            hint: "Plus de place pour les tableaux",
            preview: <WidthPreview full />,
          },
        ]}
      />
    </div>
  )
}
