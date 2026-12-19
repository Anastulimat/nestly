import type { Metadata } from "next"
import { CalendarClock, PencilLine, PiggyBank, Plus, Target, X } from "lucide-react"
import { EmptyState } from "@/components/empty-state"
import { PageHeader } from "@/components/page-header"
import { Button } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { deleteContributionAction } from "@/features/goals/actions"
import { ContributionDialog } from "@/features/goals/components/contribution-dialog"
import { GoalsSummary } from "@/features/goals/components/goals-summary"
import { GoalDelete } from "@/features/goals/components/goal-delete"
import { GoalDialog } from "@/features/goals/components/goal-dialog"
import { SavingsOverview } from "@/features/goals/components/savings-overview"
import type { ProjectionStatus } from "@/features/goals/projection"
import { getGoals, HISTORY_SIZE } from "@/features/goals/queries"
import { monthKey } from "@/features/budgets/month"
import { resolvePeriod, shortMonth } from "@/features/reports/period"
import { getBalanceSeries, getMonthlyFlows } from "@/features/reports/queries"
import { CategoryIcon } from "@/lib/category-icons"
import { db } from "@/lib/db"
import { moneyNode } from "@/components/money"
import { canWrite } from "@/lib/permissions"
import { cn } from "@/lib/utils"
import { requireMembership } from "@/server/auth"

export const metadata: Metadata = { title: "Objectifs d'épargne" }

const BAR: Record<ProjectionStatus, string> = {
  completed: "[&_[data-slot=progress-indicator]]:bg-emerald-500",
  "on-track": "[&_[data-slot=progress-indicator]]:bg-(--goal)",
  projected: "[&_[data-slot=progress-indicator]]:bg-(--goal)",
  "no-rate": "[&_[data-slot=progress-indicator]]:bg-(--goal)",
  late: "[&_[data-slot=progress-indicator]]:bg-amber-500",
}

const CHIP: Record<ProjectionStatus, { label: string; cls: string } | null> = {
  completed: { label: "Atteint", cls: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400" },
  "on-track": {
    label: "Dans les temps",
    cls: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400",
  },
  late: { label: "En retard", cls: "bg-amber-500/15 text-amber-700 dark:text-amber-400" },
  projected: { label: "En cours", cls: "bg-sky-500/15 text-sky-700 dark:text-sky-400" },
  "no-rate": { label: "Sans rythme", cls: "bg-muted text-muted-foreground" },
}

const fmtDate = (d: Date) => d.toLocaleDateString("fr-FR", { timeZone: "UTC" })
const fmtMonth = (d: Date) =>
  d.toLocaleDateString("fr-FR", { month: "long", year: "numeric", timeZone: "UTC" })

export default async function GoalsPage() {
  const { user, membership, household, householdId } = await requireMembership()
  const writable = canWrite(membership.role)
  const cur = household.currency

  // 12 derniers mois pour la vue d'ensemble (taux d'épargne et solde de l'épargne)
  const period = resolvePeriod({})
  const months = period.chartMonths
  const [overview, flows, balance, accounts] = await Promise.all([
    getGoals(householdId),
    getMonthlyFlows(householdId, user.id, months[0], period.to),
    getBalanceSeries(householdId, user.id, months),
    db.account.findMany({
      where: { householdId, isShared: true, isArchived: false },
      select: { id: true, name: true },
      orderBy: { name: "asc" },
    }),
  ])
  const { items } = overview
  const rates = months.map((m, i) => {
    const f = flows.get(monthKey(m))
    return {
      label: shortMonth(m, i === 0 || m.getUTCMonth() === 0),
      value: f && f.income > 0 ? Math.round(((f.income - f.expense) / f.income) * 1000) / 10 : null,
    }
  })
  const savingsSeries = balance.savings.series
  const hasSavings = savingsSeries.some((s) => s.balance !== 0)
  const balances = hasSavings
    ? savingsSeries.map((s, i) => ({
        label: shortMonth(s.month, i === 0 || s.month.getUTCMonth() === 0),
        value: s.balance,
      }))
    : []

  const addButton = (
    <GoalDialog
      accounts={accounts}
      trigger={
        <Button>
          <Plus className="size-4" /> Nouvel objectif
        </Button>
      }
    />
  )

  return (
    <>
      <PageHeader
        title="Objectifs d'épargne"
        description="Mettez de l'argent de côté pour vos projets et suivez votre progression."
        actions={writable && items.length > 0 ? addButton : undefined}
      />

      {items.length === 0 ? (
        <EmptyState
          icon={Target}
          title="Aucun objectif"
          description={
            writable
              ? "Créez un objectif (vacances, voiture, travaux…) avec un montant cible et une échéance."
              : "Aucun objectif d'épargne n'a été créé pour ce foyer."
          }
          action={writable && addButton}
        />
      ) : (
        <>
          <GoalsSummary
            goals={items.map((g) => ({
              id: g.id,
              name: g.name,
              color: g.color,
              saved: g.projection.saved,
              monthlyRate: g.projection.monthlyRate,
              done: g.projection.status === "completed",
            }))}
            totalSaved={overview.totalSaved}
            totalTarget={overview.totalTarget}
            completed={overview.completed}
            currency={cur}
          />

          <SavingsOverview rates={rates} balances={balances} currency={cur} />

          <div className="grid gap-4 md:grid-cols-2">
            {items.map((g) => {
              const p = g.projection
              const pct = Math.floor(p.ratio * 100)
              return (
                <Card
                  key={g.id}
                  className={cn(p.status === "late" && "ring-2 ring-amber-500/40")}
                  style={{ ["--goal" as string]: g.color ?? "var(--primary)" }}
                >
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-base">
                      <CategoryIcon name={g.icon} color={g.color} />
                      <span className="grid">
                        <span className="flex flex-wrap items-center gap-2">
                          {g.name}
                          {CHIP[p.status] && (
                            <span
                              className={cn(
                                "rounded-full px-2 py-0.5 text-xs font-medium",
                                CHIP[p.status]!.cls,
                              )}
                            >
                              {CHIP[p.status]!.label}
                            </span>
                          )}
                        </span>
                        {g.accountName && (
                          <span className="text-muted-foreground text-xs font-normal">
                            {g.accountName}
                          </span>
                        )}
                      </span>
                    </CardTitle>
                    {writable && (
                      <CardAction className="flex items-center">
                        <GoalDialog
                          accounts={accounts}
                          goal={{
                            id: g.id,
                            name: g.name,
                            targetAmount: String(g.targetAmount),
                            targetDate: g.targetDate?.toISOString().slice(0, 10) ?? null,
                            icon: g.icon,
                            color: g.color,
                            accountId: g.accountId,
                          }}
                          trigger={
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label={`Modifier l'objectif ${g.name}`}
                            >
                              <PencilLine className="size-4" />
                            </Button>
                          }
                        />
                        <GoalDelete id={g.id} name={g.name} count={g.historyCount} />
                      </CardAction>
                    )}
                  </CardHeader>
                  <CardContent className="grid gap-3">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-xl font-semibold tabular-nums">
                        {moneyNode(p.saved, cur)}
                      </span>
                      <span className="text-muted-foreground text-sm tabular-nums">
                        sur {moneyNode(g.targetAmount, cur)}
                      </span>
                    </div>
                    <div className="relative">
                      <Progress
                        locale="fr-FR"
                        value={pct}
                        aria-label={`${g.name} : ${pct} % de l'objectif`}
                        className={cn("[&_[data-slot=progress-track]]:h-2.5", BAR[p.status])}
                      />
                      {[25, 50, 75].map((m) => (
                        <span
                          key={m}
                          aria-hidden
                          className="bg-card/80 absolute top-0 h-2.5 w-0.5"
                          style={{ left: `${m}%` }}
                        />
                      ))}
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                      <span className="text-muted-foreground tabular-nums">
                        {pct} % ·{" "}
                        {p.remaining > 0 ? <>{moneyNode(p.remaining, cur)} restants</> : "terminé"}
                      </span>
                    </div>

                    <ul className="text-muted-foreground grid gap-1 text-sm">
                      {g.targetDate && p.status !== "completed" && (
                        <li className="flex items-start gap-2">
                          <CalendarClock className="mt-0.5 size-4 shrink-0" />
                          <span>
                            Échéance {fmtDate(g.targetDate)}
                            {p.overdue
                              ? " — dépassée"
                              : p.requiredMonthly !== null && (
                                  <>
                                    {" "}
                                    · il faut épargner {moneyNode(p.requiredMonthly, cur)} / mois
                                  </>
                                )}
                          </span>
                        </li>
                      )}
                      {p.status !== "completed" && (
                        <li
                          className={cn(
                            "flex items-start gap-2",
                            p.status === "late" && "font-medium text-amber-600",
                            p.status === "on-track" && "text-emerald-600 dark:text-emerald-400",
                          )}
                        >
                          <Target className="mt-0.5 size-4 shrink-0" />
                          <span>
                            {p.projectedDate && p.monthlyRate ? (
                              <>
                                Atteint vers {fmtMonth(p.projectedDate)} à{" "}
                                {moneyNode(p.monthlyRate, cur)} / mois
                                {p.status === "on-track"
                                  ? " · dans les temps"
                                  : p.status === "late"
                                    ? " · en retard sur l'échéance"
                                    : ""}
                              </>
                            ) : (
                              "Pas encore de rythme d'épargne : ajoutez des versements pour obtenir une projection."
                            )}
                          </span>
                        </li>
                      )}
                    </ul>

                    {writable && (
                      <ContributionDialog
                        goalId={g.id}
                        goalName={g.name}
                        trigger={
                          <Button variant="outline" className="w-full">
                            <PiggyBank className="size-4" /> Versement / retrait
                          </Button>
                        }
                      />
                    )}

                    {g.history.length > 0 && (
                      <details className="text-sm">
                        <summary className="text-muted-foreground hover:text-foreground cursor-pointer">
                          Derniers mouvements
                          {g.historyCount > HISTORY_SIZE &&
                            ` (${HISTORY_SIZE} sur ${g.historyCount})`}
                        </summary>
                        <ul className="mt-2 divide-y rounded-lg border">
                          {g.history.map((c) => (
                            <li key={c.id} className="flex items-center gap-2 px-3 py-2">
                              <span className="text-muted-foreground w-20 shrink-0 text-xs">
                                {fmtDate(c.date)}
                              </span>
                              <span className="min-w-0 flex-1 truncate">{c.note ?? ""}</span>
                              <span
                                className={cn(
                                  "font-medium tabular-nums",
                                  c.amount < 0
                                    ? "text-red-600 dark:text-red-400"
                                    : "text-emerald-600 dark:text-emerald-400",
                                )}
                              >
                                {c.amount > 0 ? "+" : "−"}
                                {moneyNode(Math.abs(c.amount), cur)}
                              </span>
                              {writable && (
                                <form action={deleteContributionAction}>
                                  <input type="hidden" name="id" value={c.id} />
                                  <Button
                                    type="submit"
                                    variant="ghost"
                                    size="icon-sm"
                                    aria-label="Supprimer ce mouvement"
                                  >
                                    <X className="size-3.5" />
                                  </Button>
                                </form>
                              )}
                            </li>
                          ))}
                        </ul>
                      </details>
                    )}
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </>
      )}
    </>
  )
}
