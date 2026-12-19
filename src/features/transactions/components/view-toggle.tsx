"use client"

import { CalendarDays, List } from "lucide-react"
import { useOptimistic, useTransition } from "react"
import { setTransactionsViewAction } from "@/features/preferences/actions"
import { cn } from "@/lib/utils"

const OPTIONS = [
  ["list", "Liste", List],
  ["day", "Par jour", CalendarDays],
] as const

/** Choix de l'affichage du tableau ; mémorisé (cookie) pour les prochaines visites. */
export function TransactionsViewToggle({ view }: { view: "day" | "list" }) {
  const [, start] = useTransition()
  const [current, setCurrent] = useOptimistic(view)
  return (
    <div className="flex items-center justify-end gap-2 text-sm">
      <span className="text-muted-foreground">Affichage</span>
      <div className="bg-muted inline-flex rounded-lg p-0.5" role="group" aria-label="Affichage">
        {OPTIONS.map(([value, label, Icon]) => (
          <button
            key={value}
            type="button"
            aria-pressed={current === value}
            onClick={() =>
              start(async () => {
                setCurrent(value)
                await setTransactionsViewAction(value)
              })
            }
            className={cn(
              "text-muted-foreground inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 transition",
              current === value && "bg-background text-foreground shadow-sm",
            )}
          >
            <Icon className="size-3.5" /> {label}
          </button>
        ))}
      </div>
    </div>
  )
}
