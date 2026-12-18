import type { Metadata } from "next"
import Link from "next/link"
import { ArrowDownRight, ArrowRight, ArrowUpRight, LineChart } from "lucide-react"
import { AreaLine, GroupedBars, ShareBars } from "@/components/charts"
import { EmptyState } from "@/components/empty-state"
import { PageHeader } from "@/components/page-header"
import { buttonVariants } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { monthStart } from "@/features/budgets/month"
import { getBudgetOverview } from "@/features/budgets/queries"
import { getNetWorth } from "@/features/debts/queries"
import { resolvePeriod, shortMonth } from "@/features/reports/period"
import { getBalanceSeries, getReport } from "@/features/reports/queries"
import { getRecurring } from "@/features/recurring/queries"
import { getTransactionsPage, parseFilters } from "@/features/transactions/queries"
import { formatMoney } from "@/lib/money"
import { cn } from "@/lib/utils"
import { requireMembership } from "@/server/auth"

export const metadata: Metadata = { title: "Tableau de bord" }

/** Variation en % ; null si la période de référence est vide. */
const variation = (now: number, before: number) =>
  before > 0 ? Math.round(((now - before) / before) * 100) : null

function Trend({ value, goodWhenUp }: { value: number | null; goodWhenUp: boolean }) {
  if (value === null)
    return <span className="text-muted-foreground text-xs">vs mois dernier : —</span>
  const up = value >= 0
  const good = up === goodWhenUp
  const Icon = up ? ArrowUpRight : ArrowDownRight
  return (
    <span
      className={cn(
        "flex items-center gap-1 text-xs",
        value === 0
          ? "text-muted-foreground"
          : good
            ? "text-emerald-600 dark:text-emerald-400"
            : "text-red-600 dark:text-red-400",
      )}
    >
      <Icon className="size-3.5" />
      {up ? "+" : ""}
      {value} % vs mois dernier
    </span>
  )
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ denied?: string }>
}) {
  const { user, household, householdId } = await requireMembership()
  const { denied } = await searchParams
  const cur = household.currency
  const period = resolvePeriod({})

  const [report, balance, worth, budgets, recurring, recent] = await Promise.all([
    getReport(householdId, user.id, period),
    getBalanceSeries(householdId, user.id, period.chartMonths),
    getNetWorth(householdId, user.id),
    getBudgetOverview(householdId, user.id, monthStart(new Date())),
    getRecurring(householdId, user.id, 30),
    getTransactionsPage(householdId, user.id, parseFilters({})),
  ])

  const alerts = budgets.items.filter((b) => b.status !== "ok").slice(0, 4)
  const upcoming = recurring.upcoming.slice(0, 5)
  const lastItems = recent.items.slice(0, 5)
  const empty = recent.total === 0 && worth.assets === 0
  const top = report.categories.slice(0, 6)

  const kpis = [
    {
      label: "Solde total",
      value: balance.current,
      tone: balance.current < 0 ? "text-destructive" : "",
      extra: <span className="text-muted-foreground text-xs">comptes actifs visibles</span>,
    },
    {
      label: "Revenus du mois",
      value: report.totals.income,
      tone: "text-emerald-600 dark:text-emerald-400",
      extra: (
        <Trend value={variation(report.totals.income, report.previous.income)} goodWhenUp={true} />
      ),
    },
    {
      label: "Dépenses du mois",
      value: report.totals.expense,
      tone: "text-red-600 dark:text-red-400",
      extra: (
        <Trend
          value={variation(report.totals.expense, report.previous.expense)}
          goodWhenUp={false}
        />
      ),
    },
    {
      label: "Patrimoine net",
      value: worth.netWorth,
      tone: worth.netWorth < 0 ? "text-destructive" : "",
      extra: (
        <Link href="/debts" className="text-muted-foreground text-xs hover:underline">
          dettes : {formatMoney(worth.liabilities, cur)}
        </Link>
      ),
    },
  ]

  return (
    <>
      {denied && (
        <p role="alert" className="bg-destructive/10 text-destructive rounded-lg px-4 py-3 text-sm">
          Vous n&apos;avez pas les droits nécessaires pour cette page.
        </p>
      )}
      <PageHeader
        title={`Bonjour ${user.name.split(" ")[0]} 👋`}
        description={`Voici la situation du foyer « ${household.name} ».`}
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((k) => (
          <Card key={k.label}>
            <CardHeader>
              <CardDescription>{k.label}</CardDescription>
              <CardTitle className={cn("text-2xl tabular-nums", k.tone)}>
                {formatMoney(k.value, cur)}
              </CardTitle>
              {k.extra}
            </CardHeader>
          </Card>
        ))}
      </div>

      {empty ? (
        <EmptyState
          icon={LineChart}
          title="Vos graphiques arrivent bientôt"
          description="Ajoutez des comptes et des transactions : le tableau de bord se remplira automatiquement."
          action={
            <Link href="/accounts" className={buttonVariants()}>
              Créer un compte
            </Link>
          }
        />
      ) : (
        <>
          <div className="grid gap-4 lg:grid-cols-5">
            <Card className="lg:col-span-3">
              <CardHeader>
                <CardTitle className="text-base">Revenus et dépenses</CardTitle>
                <CardDescription>6 derniers mois</CardDescription>
              </CardHeader>
              <CardContent>
                <GroupedBars
                  width={520}
                  title="Revenus et dépenses des 6 derniers mois"
                  names={["Revenus", "Dépenses"]}
                  data={report.months.slice(-6).map((m) => ({
                    label: shortMonth(m.month),
                    a: m.income,
                    b: m.expense,
                  }))}
                />
              </CardContent>
            </Card>
            <Card className="lg:col-span-2">
              <CardHeader>
                <CardTitle className="text-base">Dépenses par catégorie</CardTitle>
                <CardDescription>Ce mois-ci</CardDescription>
              </CardHeader>
              <CardContent>
                {top.length === 0 ? (
                  <p className="text-muted-foreground text-sm">Aucune dépense ce mois-ci.</p>
                ) : (
                  <ShareBars
                    format={(n) => formatMoney(n, cur)}
                    data={top.map((c) => ({
                      id: c.id,
                      label: c.name,
                      value: c.total,
                      color: c.color,
                      share: c.share,
                    }))}
                  />
                )}
                {report.categories.length > top.length && (
                  <Link
                    href="/reports"
                    className="text-muted-foreground mt-4 flex items-center gap-1 text-sm hover:underline"
                  >
                    Toutes les catégories <ArrowRight className="size-3.5" />
                  </Link>
                )}
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Évolution du solde</CardTitle>
              <CardDescription>Solde total en fin de mois, 12 derniers mois</CardDescription>
            </CardHeader>
            <CardContent>
              <AreaLine
                width={900}
                title="Évolution du solde total sur 12 mois"
                data={balance.series.map((s) => ({
                  label: shortMonth(s.month),
                  value: s.balance,
                }))}
              />
            </CardContent>
          </Card>

          <div className="grid gap-4 lg:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="text-base">Budgets à surveiller</CardTitle>
                <CardDescription>Dépassés ou presque atteints ce mois-ci</CardDescription>
              </CardHeader>
              <CardContent className="grid gap-4">
                {alerts.length === 0 ? (
                  <p className="text-muted-foreground text-sm">
                    {budgets.items.length === 0
                      ? "Aucun budget défini ce mois-ci."
                      : "Tous vos budgets sont sous contrôle."}
                  </p>
                ) : (
                  alerts.map((b) => (
                    <div key={b.id} className="grid gap-1.5 text-sm">
                      <div className="flex justify-between gap-2">
                        <span className="font-medium">{b.category.name}</span>
                        <span
                          className={cn(
                            "tabular-nums",
                            b.status === "over"
                              ? "font-medium text-red-600 dark:text-red-400"
                              : "text-amber-600",
                          )}
                        >
                          {formatMoney(b.spent, cur)} / {formatMoney(b.available, cur)}
                        </span>
                      </div>
                      <Progress
                        locale="fr-FR"
                        value={Math.min(100, Math.round(b.ratio * 100))}
                        aria-label={`${b.category.name} : ${Math.round(b.ratio * 100)} % du budget`}
                        className={cn(
                          "[&_[data-slot=progress-track]]:h-2",
                          b.status === "over"
                            ? "[&_[data-slot=progress-indicator]]:bg-red-500"
                            : "[&_[data-slot=progress-indicator]]:bg-amber-500",
                        )}
                      />
                    </div>
                  ))
                )}
                <Link
                  href="/budgets"
                  className="text-muted-foreground flex items-center gap-1 text-sm hover:underline"
                >
                  Voir les budgets <ArrowRight className="size-3.5" />
                </Link>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-base">Prochaines échéances</CardTitle>
                <CardDescription>Transactions récurrentes des 30 prochains jours</CardDescription>
              </CardHeader>
              <CardContent className="grid gap-3">
                {upcoming.length === 0 ? (
                  <p className="text-muted-foreground text-sm">Aucune échéance à venir.</p>
                ) : (
                  <ul className="grid gap-3">
                    {upcoming.map((u) => (
                      <li key={u.key} className="flex items-center justify-between gap-3 text-sm">
                        <span className="grid min-w-0">
                          <span className="truncate font-medium">{u.rule.description}</span>
                          <span className="text-muted-foreground text-xs">
                            {u.date.toLocaleDateString("fr-FR", {
                              weekday: "short",
                              day: "numeric",
                              month: "short",
                              timeZone: "UTC",
                            })}
                          </span>
                        </span>
                        <span
                          className={cn(
                            "whitespace-nowrap tabular-nums",
                            u.rule.type === "INCOME"
                              ? "text-emerald-600 dark:text-emerald-400"
                              : u.rule.type === "EXPENSE"
                                ? "text-red-600 dark:text-red-400"
                                : "text-muted-foreground",
                          )}
                        >
                          {u.rule.type === "INCOME" ? "+" : u.rule.type === "EXPENSE" ? "−" : ""}
                          {formatMoney(u.rule.amount, cur)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
                <Link
                  href="/recurring"
                  className="text-muted-foreground flex items-center gap-1 text-sm hover:underline"
                >
                  Voir les récurrences <ArrowRight className="size-3.5" />
                </Link>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle className="text-base">Dernières transactions</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-3">
              {lastItems.length === 0 ? (
                <p className="text-muted-foreground text-sm">Aucune transaction.</p>
              ) : (
                <ul className="divide-y">
                  {lastItems.map((t) => (
                    <li
                      key={t.id}
                      className="flex items-center justify-between gap-3 py-2.5 text-sm"
                    >
                      <span className="grid min-w-0">
                        <span className="truncate font-medium">{t.description}</span>
                        <span className="text-muted-foreground text-xs">
                          {t.date.toLocaleDateString("fr-FR", { timeZone: "UTC" })} ·{" "}
                          {t.type === "TRANSFER"
                            ? "Virement"
                            : (t.category?.name ?? "Sans catégorie")}{" "}
                          · {t.account.name}
                        </span>
                      </span>
                      <span
                        className={cn(
                          "font-medium whitespace-nowrap tabular-nums",
                          t.type === "INCOME" && "text-emerald-600 dark:text-emerald-400",
                          t.type === "EXPENSE" && "text-red-600 dark:text-red-400",
                          t.type === "TRANSFER" && "text-muted-foreground",
                        )}
                      >
                        {t.type === "INCOME" ? "+" : t.type === "EXPENSE" ? "−" : ""}
                        {formatMoney(t.amount, cur)}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
              <Link
                href="/transactions"
                className="text-muted-foreground flex items-center gap-1 text-sm hover:underline"
              >
                Toutes les transactions <ArrowRight className="size-3.5" />
              </Link>
            </CardContent>
          </Card>
        </>
      )}
    </>
  )
}
