import { CheckCircle2, Flag, PiggyBank, TrendingUp } from "lucide-react"
import { RingGauge } from "@/components/ring-gauge"
import { formatMoney } from "@/lib/money"
import { moneyNode } from "@/components/money"
import { cn } from "@/lib/utils"

type Goal = {
  id: string
  name: string
  color: string | null
  saved: number
  monthlyRate: number | null
  done: boolean
}

/** Vue d'ensemble des objectifs : jauge globale, chiffres clés et part de chaque objectif dans l'épargne. */
export function GoalsSummary({
  goals,
  totalSaved,
  totalTarget,
  completed,
  currency,
}: {
  goals: Goal[]
  totalSaved: number
  totalTarget: number
  completed: number
  currency: string
}) {
  const ratio = totalTarget > 0 ? Math.min(1, totalSaved / totalTarget) : 0
  const left = Math.max(0, totalTarget - totalSaved)
  const monthly = goals.filter((g) => !g.done).reduce((s, g) => s + (g.monthlyRate ?? 0), 0)
  const parts = goals.filter((g) => g.saved > 0)
  const base = parts.reduce((s, g) => s + g.saved, 0)

  return (
    <section
      aria-label="Résumé des objectifs"
      className="bg-card grid gap-6 rounded-2xl border p-5 sm:p-6"
    >
      <div className="grid gap-6 md:grid-cols-[auto_1fr] md:items-center">
        <RingGauge
          ratio={ratio}
          label="de l'objectif global"
          strokeClass={ratio >= 1 ? "stroke-emerald-500" : "stroke-primary"}
          textClass={ratio >= 1 ? "text-emerald-600 dark:text-emerald-400" : "text-primary"}
          ariaLabel={`${Math.round(ratio * 100)} % de l'objectif cumulé atteint`}
        />
        <div className="grid gap-3 sm:grid-cols-2">
          <Kpi icon={PiggyBank} label="Épargné" value={moneyNode(totalSaved, currency)} />
          <Kpi icon={Flag} label="Objectif cumulé" value={moneyNode(totalTarget, currency)} />
          <Kpi
            icon={TrendingUp}
            label="Reste à épargner"
            value={moneyNode(left, currency)}
            hint={
              monthly > 0 ? (
                <>≈ {moneyNode(monthly, currency)} / mois de rythme actuel</>
              ) : undefined
            }
          />
          <Kpi
            icon={CheckCircle2}
            label="Objectifs atteints"
            value={`${completed} / ${goals.length}`}
            valueClass={completed > 0 ? "text-emerald-600 dark:text-emerald-400" : undefined}
          />
        </div>
      </div>

      {parts.length > 1 && (
        <div className="grid gap-2">
          <h2 className="text-sm font-medium">Où va votre épargne</h2>
          <div
            className="flex h-3 gap-0.5 overflow-hidden rounded-full"
            role="img"
            aria-label="Répartition de l'épargne par objectif"
          >
            {parts.map((g) => (
              <div
                key={g.id}
                title={`${g.name} : ${formatMoney(g.saved, currency)}`}
                style={{
                  width: `${(g.saved / base) * 100}%`,
                  backgroundColor: g.color ?? "#64748b",
                }}
              />
            ))}
          </div>
          <ul className="text-muted-foreground flex flex-wrap gap-x-4 gap-y-1 text-xs">
            {parts.map((g) => (
              <li key={g.id} className="flex items-center gap-1.5">
                <span
                  className="size-2.5 rounded-full"
                  style={{ backgroundColor: g.color ?? "#64748b" }}
                />
                {g.name}
                <span className="tabular-nums">{Math.round((g.saved / base) * 100)} %</span>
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
  hint,
  valueClass,
}: {
  icon: typeof PiggyBank
  label: string
  value: React.ReactNode
  hint?: React.ReactNode
  valueClass?: string
}) {
  return (
    <div className="bg-muted/50 grid gap-1 rounded-xl p-3">
      <span className="text-muted-foreground flex items-center gap-1.5 text-xs">
        <Icon className="size-3.5" /> {label}
      </span>
      <span className={cn("text-xl font-semibold tabular-nums", valueClass)}>{value}</span>
      {hint && <span className="text-muted-foreground text-xs">{hint}</span>}
    </div>
  )
}
