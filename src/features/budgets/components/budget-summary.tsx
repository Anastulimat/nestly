import { CalendarClock, Gauge, Target, Wallet } from "lucide-react"
import { RingGauge } from "@/components/ring-gauge"
import { formatMoney } from "@/lib/money"
import { moneyNode } from "@/components/money"
import { cn } from "@/lib/utils"
import type { BudgetItem } from "../queries"

type Props = {
  items: BudgetItem[]
  totalAvailable: number
  totalSpent: number
  totalRemaining: number
  currency: string
  /** Part du mois écoulée (0–1) ; absente pour un mois futur. */
  elapsed: number | null
  daysLeft: number | null
}

const tone = (ratio: number) =>
  ratio > 1
    ? { stroke: "stroke-red-500", text: "text-red-600 dark:text-red-400" }
    : ratio >= 0.8
      ? { stroke: "stroke-amber-500", text: "text-amber-600 dark:text-amber-400" }
      : { stroke: "stroke-primary", text: "text-primary" }

/** Vue d'ensemble : jauge globale, chiffres clés, rythme du mois et répartition des plafonds. */
export function BudgetSummary({
  items,
  totalAvailable,
  totalSpent,
  totalRemaining,
  currency,
  elapsed,
  daysLeft,
}: Props) {
  const ratio = totalAvailable > 0 ? totalSpent / totalAvailable : 0
  const t = tone(ratio)

  const expected = elapsed == null ? null : totalAvailable * elapsed
  const ahead = expected != null && totalSpent > expected + 0.005
  const perDay = daysLeft && daysLeft > 0 && totalRemaining > 0 ? totalRemaining / daysLeft : null

  const parts = items.filter((i) => i.available > 0).sort((a, b) => b.available - a.available)
  const base = parts.reduce((s, i) => s + i.available, 0)

  return (
    <section
      aria-label="Résumé du budget"
      className="bg-card grid gap-6 rounded-2xl border p-5 sm:p-6"
    >
      <div className="grid gap-6 md:grid-cols-[auto_1fr] md:items-center">
        <RingGauge
          ratio={ratio}
          label="du budget utilisé"
          strokeClass={t.stroke}
          textClass={t.text}
          ariaLabel={`${Math.round(ratio * 100)} % du budget total utilisé`}
        />

        <div className="grid gap-4">
          <div className="grid gap-3 sm:grid-cols-3">
            <Kpi icon={Target} label="Budget total" value={moneyNode(totalAvailable, currency)} />
            <Kpi icon={Wallet} label="Dépensé" value={moneyNode(totalSpent, currency)} />
            <Kpi
              icon={Gauge}
              label={totalRemaining < 0 ? "Dépassement" : "Restant"}
              value={moneyNode(Math.abs(totalRemaining), currency)}
              valueClass={
                totalRemaining < 0
                  ? "text-red-600 dark:text-red-400"
                  : "text-emerald-600 dark:text-emerald-400"
              }
            />
          </div>
          {expected != null && (
            <p
              className={cn(
                "flex items-start gap-2 rounded-lg px-3 py-2 text-sm",
                ahead
                  ? "bg-amber-500/10 text-amber-800 dark:text-amber-300"
                  : "bg-emerald-500/10 text-emerald-800 dark:text-emerald-300",
              )}
            >
              <CalendarClock className="mt-0.5 size-4 shrink-0" />
              <span>
                {ahead ? (
                  <>
                    Vous dépensez plus vite que le mois :{" "}
                    {moneyNode(totalSpent - expected, currency)} au-dessus du rythme.
                  </>
                ) : (
                  "Vous êtes dans les clous pour ce stade du mois."
                )}
                {perDay != null && (
                  <>
                    {" "}
                    Il reste environ {moneyNode(perDay, currency)} par jour jusqu&apos;à la fin du mois.
                  </>
                )}
              </span>
            </p>
          )}
        </div>
      </div>

      {parts.length > 1 && (
        <div className="grid gap-2">
          <h2 className="text-sm font-medium">Répartition des plafonds</h2>
          <div
            className="flex h-3 gap-0.5 overflow-hidden rounded-full"
            role="img"
            aria-label="Répartition du budget par catégorie"
          >
            {parts.map((i) => (
              <div
                key={i.id}
                title={`${i.category.name} : ${formatMoney(i.available, currency)}`}
                style={{
                  width: `${(i.available / base) * 100}%`,
                  backgroundColor: i.category.color ?? "#64748b",
                }}
              />
            ))}
          </div>
          <ul className="text-muted-foreground flex flex-wrap gap-x-4 gap-y-1 text-xs">
            {parts.map((i) => (
              <li key={i.id} className="flex items-center gap-1.5">
                <span
                  className="size-2.5 rounded-full"
                  style={{ backgroundColor: i.category.color ?? "#64748b" }}
                />
                {i.category.name}
                <span className="tabular-nums">{Math.round((i.available / base) * 100)} %</span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}

function Kpi({
  icon: Icon,
  label,
  value,
  valueClass,
}: {
  icon: typeof Wallet
  label: string
  value: React.ReactNode
  valueClass?: string
}) {
  return (
    <div className="bg-muted/50 grid gap-1 rounded-xl p-3">
      <span className="text-muted-foreground flex items-center gap-1.5 text-xs">
        <Icon className="size-3.5" /> {label}
      </span>
      <span className={cn("text-xl font-semibold tabular-nums", valueClass)}>{value}</span>
    </div>
  )
}
