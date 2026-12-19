import type { Metadata } from "next"
import Link from "next/link"
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  Banknote,
  BarChart3,
  CalendarClock,
  CheckCircle2,
  LineChart,
  PiggyBank,
  Plus,
  TrendingDown,
  TrendingUp,
  Wallet,
} from "lucide-react"
import { DonutChart, GroupedBars, Sparkline } from "@/components/charts"
import { EmptyState } from "@/components/empty-state"
import { PageHeader } from "@/components/page-header"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { visibleAccountsWhere } from "@/features/accounts/queries"
import { monthLabel, monthStart } from "@/features/budgets/month"
import { getBudgetOverview, type BudgetItem } from "@/features/budgets/queries"
import { getNetWorth } from "@/features/debts/queries"
import { resolvePeriod, shortMonth } from "@/features/reports/period"
import { getBalanceSeries, getReport } from "@/features/reports/queries"
import { getRecurring } from "@/features/recurring/queries"
import { TransactionDialog } from "@/features/transactions/components/transaction-dialog"
import { getTransactionsPage, parseFilters } from "@/features/transactions/queries"
import { CategoryIcon } from "@/lib/category-icons"
import { db } from "@/lib/db"
import { formatMoney } from "@/lib/money"
import { canWrite } from "@/lib/permissions"
import { cn } from "@/lib/utils"
import { requireMembership } from "@/server/auth"

export const metadata: Metadata = { title: "Tableau de bord" }

/** Variation en % ; null si la période de référence est vide. */
const variation = (now: number, before: number) =>
  before > 0 ? Math.round(((now - before) / before) * 100) : null

const STATUS: Record<BudgetItem["status"], { bar: string; text: string }> = {
  ok: { bar: "[&_[data-slot=progress-indicator]]:bg-primary", text: "text-muted-foreground" },
  warning: {
    bar: "[&_[data-slot=progress-indicator]]:bg-amber-500",
    text: "text-amber-600 dark:text-amber-400",
  },
  over: {
    bar: "[&_[data-slot=progress-indicator]]:bg-red-500",
    text: "text-red-600 dark:text-red-400",
  },
}

function Trend({ value, goodWhenUp }: { value: number | null; goodWhenUp: boolean }) {
  if (value === null) return <span className="text-muted-foreground text-xs">—</span>
  const up = value >= 0
  const good = up === goodWhenUp
  const Icon = up ? ArrowUpRight : ArrowDownRight
  return (
    <span
      className={cn(
        "flex items-center gap-0.5 text-xs font-medium",
        value === 0
          ? "text-muted-foreground"
          : good
            ? "text-emerald-600 dark:text-emerald-400"
            : "text-red-600 dark:text-red-400",
      )}
    >
      <Icon className="size-3.5" />
      {up ? "+" : ""}
      {value} %
    </span>
  )
}

const TONES = {
  good: "border-emerald-500/30 bg-emerald-500/10 text-emerald-800 dark:text-emerald-300",
  warn: "border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300",
  bad: "border-red-500/30 bg-red-500/10 text-red-800 dark:text-red-300",
  info: "bg-muted/60 text-foreground",
}

function Insight({
  tone,
  icon: Icon,
  href,
  children,
}: {
  tone: keyof typeof TONES
  icon: typeof AlertTriangle
  href: string
  children: React.ReactNode
}) {
  return (
    <Link
      href={href}
      className={cn(
        "flex items-start gap-2.5 rounded-xl border p-3 text-sm transition-opacity hover:opacity-80",
        TONES[tone],
      )}
    >
      <Icon className="mt-0.5 size-4 shrink-0" />
      <span>{children}</span>
    </Link>
  )
}

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ denied?: string }>
}) {
  const { user, membership, household, householdId } = await requireMembership()
  const { denied } = await searchParams
  const writable = canWrite(membership.role)
  const cur = household.currency
  const money = (n: Parameters<typeof formatMoney>[0]) => formatMoney(n, cur)
  const period = resolvePeriod({})
  const now = new Date()
  const monthName = monthLabel(monthStart(now))
  const monthTitle = monthName.charAt(0).toUpperCase() + monthName.slice(1)

  const [report, balance, worth, budgets, recurring, recent, accounts, categories] =
    await Promise.all([
      getReport(householdId, user.id, period),
      getBalanceSeries(householdId, user.id, period.chartMonths),
      getNetWorth(householdId, user.id),
      getBudgetOverview(householdId, user.id, monthStart(now)),
      getRecurring(householdId, user.id, 30),
      getTransactionsPage(householdId, user.id, parseFilters({})),
      db.account.findMany({
        where: { ...visibleAccountsWhere(householdId, user.id), isArchived: false },
        select: { id: true, name: true, color: true },
        orderBy: { createdAt: "asc" },
      }),
      db.category.findMany({
        where: { householdId },
        select: { id: true, name: true, type: true, icon: true, color: true },
        orderBy: [{ type: "asc" }, { name: "asc" }],
      }),
    ])

  const income = report.totals.income
  const expense = report.totals.expense
  const net = Math.round((income - expense) * 100) / 100
  const savingsRate = income > 0 ? Math.round((net / income) * 100) : null
  const expenseTrend = variation(expense, report.previous.expense)
  const incomeTrend = variation(income, report.previous.income)

  // courant et épargne : montant actuel, variation depuis la fin du mois dernier, courbe sur 12 mois
  const group = (g: typeof balance.available) => {
    const values = g.series.map((x) => x.balance)
    return {
      current: g.current,
      values,
      labels: g.series.map((x) => shortMonth(x.month, true)),
      delta:
        values.length >= 2 ? Math.round((g.current - values[values.length - 2]) * 100) / 100 : 0,
    }
  }
  const available = group(balance.available)
  const savings = group(balance.savings)
  const totalDelta = Math.round((available.delta + savings.delta) * 100) / 100

  const alerts = budgets.items.filter((b) => b.status !== "ok")
  const rank = { over: 0, warning: 1, ok: 2 }
  const budgetRows = [...budgets.items]
    .sort((a, b) => rank[a.status] - rank[b.status] || b.ratio - a.ratio)
    .slice(0, 4)
  const budgetRatio =
    budgets.totalAvailable > 0 ? Math.round((budgets.totalSpent / budgets.totalAvailable) * 100) : 0

  const upcoming = recurring.upcoming.slice(0, 4)
  const next = recurring.upcoming[0]
  const todayUtc = Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate())
  const daysToNext = next ? Math.round((next.date.getTime() - todayUtc) / 86_400_000) : null

  const lastItems = recent.items.slice(0, 6)
  const empty = recent.total === 0 && worth.assets === 0

  // anneau : 5 plus grosses catégories + « Autres »
  const cats = report.categories
  const top = cats.slice(0, 5).map((c) => ({
    id: c.id,
    label: c.name,
    value: c.total,
    color: c.color ?? "#64748b",
  }))
  const otherSum = cats.slice(5).reduce((s, c) => s + c.total, 0)
  if (otherSum > 0) top.push({ id: "others", label: "Autres", value: otherSum, color: "#94a3b8" })

  const bestCategory = cats[0]

  return (
    <>
      {denied && (
        <p role="alert" className="bg-destructive/10 text-destructive rounded-lg px-4 py-3 text-sm">
          Vous n&apos;avez pas les droits nécessaires pour cette page.
        </p>
      )}
      <PageHeader
        title={`Bonjour ${user.name.split(" ")[0]} 👋`}
        description={`${monthTitle} · foyer « ${household.name} »`}
        actions={
          <>
            <Link href="/reports" className={buttonVariants({ variant: "outline" })}>
              <BarChart3 className="size-4" /> Rapports
            </Link>
            {writable && accounts.length > 0 && (
              <TransactionDialog
                accounts={accounts}
                categories={categories}
                trigger={
                  <Button>
                    <Plus className="size-4" /> Nouvelle transaction
                  </Button>
                }
              />
            )}
          </>
        }
      />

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
          {/* 1. L'essentiel : trois repères, de même poids */}
          <section aria-label="Situation" className="grid gap-4">
            <dl className="bg-muted/50 grid grid-cols-1 divide-y rounded-xl border text-sm sm:grid-cols-3 sm:divide-x sm:divide-y-0">
              <div className="flex items-center justify-between gap-3 px-4 py-3 sm:grid sm:justify-start sm:gap-0.5">
                <dt className="text-muted-foreground flex items-center gap-1.5 text-xs">
                  <Wallet className="size-3.5" /> Solde total
                </dt>
                <dd className="flex items-baseline gap-2">
                  <span
                    className={cn(
                      "text-base font-semibold tabular-nums",
                      balance.current < 0 && "text-destructive",
                    )}
                  >
                    {money(balance.current)}
                  </span>
                  <span
                    className={cn(
                      "text-xs font-medium tabular-nums",
                      totalDelta >= 0
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-red-600 dark:text-red-400",
                    )}
                  >
                    {totalDelta >= 0 ? "+" : "−"}
                    {money(Math.abs(totalDelta))} ce mois
                  </span>
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3 px-4 py-3 sm:grid sm:justify-start sm:gap-0.5">
                <dt className="text-muted-foreground text-xs">Patrimoine net</dt>
                <dd
                  className={cn(
                    "text-base font-semibold tabular-nums",
                    worth.netWorth < 0 && "text-destructive",
                  )}
                >
                  {money(worth.netWorth)}
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3 px-4 py-3 sm:grid sm:justify-start sm:gap-0.5">
                <dt className="text-muted-foreground text-xs">Dettes restantes</dt>
                <dd className="text-base font-semibold tabular-nums">
                  <Link href="/debts" className="hover:underline">
                    {money(worth.liabilities)}
                  </Link>
                </dd>
              </div>
            </dl>

            <div className="grid gap-4 md:grid-cols-3">
              {[
                {
                  key: "available",
                  label: "Comptes courants",
                  icon: Banknote,
                  data: available,
                  tone: "bg-sky-500/15 text-sky-600 dark:text-sky-400",
                  stroke: "stroke-sky-500",
                  fill: "fill-sky-500/15",
                  dot: "fill-sky-500",
                },
                {
                  key: "savings",
                  label: "Épargne",
                  icon: PiggyBank,
                  data: savings,
                  tone: "bg-violet-500/15 text-violet-600 dark:text-violet-400",
                  stroke: "stroke-violet-500",
                  fill: "fill-violet-500/15",
                  dot: "fill-violet-500",
                },
              ].map((g) => (
                <Link
                  key={g.key}
                  href="/accounts"
                  className="bg-card hover:border-primary/40 grid content-between gap-4 rounded-2xl border p-5 transition-colors"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-3">
                      <span
                        className={cn(
                          "flex size-10 shrink-0 items-center justify-center rounded-xl",
                          g.tone,
                        )}
                      >
                        <g.icon className="size-5" />
                      </span>
                      <span className="grid leading-tight">
                        <span className="text-sm font-medium whitespace-nowrap">{g.label}</span>
                      </span>
                    </div>
                    <span
                      className={cn(
                        "flex shrink-0 items-center gap-0.5 rounded-full px-2 py-0.5 text-xs font-medium tabular-nums",
                        g.data.delta === 0
                          ? "bg-muted text-muted-foreground"
                          : g.data.delta > 0
                            ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                            : "bg-red-500/15 text-red-700 dark:text-red-400",
                      )}
                    >
                      {g.data.delta >= 0 ? (
                        <ArrowUpRight className="size-3.5" />
                      ) : (
                        <ArrowDownRight className="size-3.5" />
                      )}
                      {money(Math.abs(g.data.delta))}
                    </span>
                  </div>
                  <div className="grid gap-0.5">
                    <span
                      className={cn(
                        "text-3xl font-semibold tracking-tight tabular-nums",
                        g.data.current < 0 && "text-destructive",
                      )}
                    >
                      {money(g.data.current)}
                    </span>
                    <span className="text-muted-foreground text-xs">
                      {g.data.delta === 0
                        ? "Stable ce mois-ci"
                        : `${g.data.delta > 0 ? "En hausse" : "En baisse"} ce mois-ci`}
                    </span>
                  </div>
                  <div className="grid gap-1">
                    <Sparkline
                      values={g.data.values}
                      labels={g.data.labels}
                      currency={cur}
                      title={`Évolution : ${g.label}, 12 derniers mois`}
                      strokeClass={g.stroke}
                      fillClass={g.fill}
                      dotClass={g.dot}
                    />
                    <div className="text-muted-foreground flex justify-between text-[11px]">
                      <span>12 mois</span>
                      <span>aujourd&apos;hui</span>
                    </div>
                  </div>
                </Link>
              ))}

              <Link
                href="/reports"
                className="bg-card hover:border-primary/40 grid content-between gap-4 rounded-2xl border p-5 transition-colors"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <span
                      className={cn(
                        "flex size-10 shrink-0 items-center justify-center rounded-xl",
                        net >= 0
                          ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                          : "bg-red-500/15 text-red-600 dark:text-red-400",
                      )}
                    >
                      {net >= 0 ? (
                        <TrendingUp className="size-5" />
                      ) : (
                        <TrendingDown className="size-5" />
                      )}
                    </span>
                    <span className="grid leading-tight">
                      <span className="text-sm font-medium whitespace-nowrap">
                        Résultat du mois
                      </span>
                    </span>
                  </div>
                  {savingsRate !== null && net >= 0 && (
                    <span className="flex shrink-0 items-center rounded-full bg-emerald-500/15 px-2 py-0.5 text-xs font-medium text-emerald-700 tabular-nums dark:text-emerald-400">
                      {savingsRate} % épargné
                    </span>
                  )}
                </div>
                <div className="grid gap-0.5">
                  <span
                    className={cn(
                      "text-3xl font-semibold tracking-tight tabular-nums",
                      net >= 0
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-red-600 dark:text-red-400",
                    )}
                  >
                    {net >= 0 ? "+" : "−"}
                    {money(Math.abs(net))}
                  </span>
                  <span className="text-muted-foreground text-xs">
                    {savingsRate === null
                      ? "Aucun revenu ce mois-ci."
                      : net >= 0
                        ? "Vous gagnez plus que vous ne dépensez."
                        : "Vous dépensez plus que vous ne gagnez."}
                  </span>
                </div>
                <div className="grid gap-2.5">
                  <div
                    className="bg-muted flex h-2 overflow-hidden rounded-full"
                    role="img"
                    aria-label={`Revenus ${money(income)}, dépenses ${money(expense)}`}
                  >
                    <div
                      className="bg-emerald-500"
                      style={{
                        width: `${income + expense > 0 ? (income / (income + expense)) * 100 : 0}%`,
                      }}
                    />
                    <div
                      className="bg-red-500"
                      style={{
                        width: `${income + expense > 0 ? (expense / (income + expense)) * 100 : 0}%`,
                      }}
                    />
                  </div>
                  <dl className="grid gap-1 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <dt className="flex items-center gap-1.5">
                        <span className="size-2 rounded-full bg-emerald-500" /> Revenus
                      </dt>
                      <dd className="flex items-center gap-2">
                        <Trend value={incomeTrend} goodWhenUp />
                        <span className="font-medium tabular-nums">{money(income)}</span>
                      </dd>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <dt className="flex items-center gap-1.5">
                        <span className="size-2 rounded-full bg-red-500" /> Dépenses
                      </dt>
                      <dd className="flex items-center gap-2">
                        <Trend value={expenseTrend} goodWhenUp={false} />
                        <span className="font-medium tabular-nums">{money(expense)}</span>
                      </dd>
                    </div>
                  </dl>
                </div>
              </Link>
            </div>
          </section>

          {/* 2. À retenir */}
          <section
            aria-label="À retenir"
            className="grid [grid-template-columns:repeat(auto-fit,minmax(260px,1fr))] gap-3"
          >
            {budgets.items.length > 0 &&
              (alerts.length > 0 ? (
                <Insight
                  tone={alerts.some((a) => a.status === "over") ? "bad" : "warn"}
                  icon={AlertTriangle}
                  href="/budgets"
                >
                  <strong>
                    {alerts.length} budget{alerts.length > 1 ? "s" : ""} à surveiller
                  </strong>{" "}
                  :{" "}
                  {alerts
                    .slice(0, 2)
                    .map((a) => a.category.name)
                    .join(", ")}
                  {alerts.length > 2 ? "…" : ""}
                </Insight>
              ) : (
                <Insight tone="good" icon={CheckCircle2} href="/budgets">
                  <strong>Budgets sous contrôle</strong> : {budgetRatio} % utilisé ce mois-ci.
                </Insight>
              ))}
            {expenseTrend !== null && (
              <Insight
                tone={expenseTrend > 10 ? "warn" : expenseTrend < -10 ? "good" : "info"}
                icon={expenseTrend >= 0 ? TrendingUp : TrendingDown}
                href="/reports"
              >
                {expenseTrend > 10 ? (
                  <>
                    <strong>Dépenses en hausse</strong> de {expenseTrend} % par rapport au mois
                    dernier.
                  </>
                ) : expenseTrend < -10 ? (
                  <>
                    <strong>Dépenses en baisse</strong> de {Math.abs(expenseTrend)} % par rapport au
                    mois dernier.
                  </>
                ) : (
                  <>
                    <strong>Dépenses stables</strong> par rapport au mois dernier.
                  </>
                )}
                {bestCategory && ` Premier poste : ${bestCategory.name}.`}
              </Insight>
            )}
            {next && daysToNext !== null && (
              <Insight tone="info" icon={CalendarClock} href="/recurring">
                <strong>
                  {daysToNext <= 0
                    ? "Aujourd'hui"
                    : daysToNext === 1
                      ? "Demain"
                      : `Dans ${daysToNext} jours`}
                </strong>{" "}
                : {next.rule.description} (
                {next.rule.type === "INCOME" ? "+" : next.rule.type === "EXPENSE" ? "−" : ""}
                {money(next.rule.amount)})
              </Insight>
            )}
          </section>

          {/* 3. Graphiques */}
          <div className="grid gap-4 lg:grid-cols-5">
            <Card className="lg:col-span-3">
              <CardHeader>
                <CardTitle className="text-base">Revenus et dépenses</CardTitle>
                <CardDescription>6 derniers mois</CardDescription>
              </CardHeader>
              <CardContent>
                <GroupedBars
                  width={520}
                  currency={cur}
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
                <CardTitle className="text-base">Où part votre argent</CardTitle>
                <CardDescription>Dépenses par catégorie, ce mois-ci</CardDescription>
              </CardHeader>
              <CardContent>
                {top.length === 0 ? (
                  <p className="text-muted-foreground py-6 text-center text-sm">
                    Aucune dépense ce mois-ci.
                  </p>
                ) : (
                  <DonutChart
                    data={top}
                    total={report.expenseTotal}
                    centerLabel="dépensés"
                    title="Répartition des dépenses du mois par catégorie"
                    currency={cur}
                    className="sm:grid-cols-1 sm:justify-items-center"
                  />
                )}
                {cats.length > 0 && (
                  <Link
                    href="/reports"
                    className="text-muted-foreground mt-4 flex items-center gap-1 text-sm hover:underline"
                  >
                    Détail par catégorie <ArrowRight className="size-3.5" />
                  </Link>
                )}
              </CardContent>
            </Card>
          </div>

          {/* 4. Détail : activité et suivi */}
          <div className="grid gap-4 lg:grid-cols-5">
            <Card className="lg:col-span-3">
              <CardHeader>
                <CardTitle className="text-base">Dernières transactions</CardTitle>
              </CardHeader>
              <CardContent className="grid gap-3">
                {lastItems.length === 0 ? (
                  <p className="text-muted-foreground text-sm">Aucune transaction.</p>
                ) : (
                  <ul className="divide-y">
                    {lastItems.map((t) => (
                      <li key={t.id} className="flex items-center gap-3 py-2.5 text-sm">
                        {t.type === "TRANSFER" ? (
                          <span className="bg-muted text-muted-foreground flex size-9 shrink-0 items-center justify-center rounded-lg">
                            <ArrowRight className="size-4" />
                          </span>
                        ) : (
                          <CategoryIcon
                            name={t.category?.icon ?? null}
                            color={t.category?.color ?? null}
                            className="flex size-9 shrink-0 items-center justify-center rounded-lg"
                          />
                        )}
                        <span className="grid min-w-0 flex-1">
                          <span className="truncate font-medium">{t.description}</span>
                          <span className="text-muted-foreground truncate text-xs">
                            {t.date.toLocaleDateString("fr-FR", {
                              day: "numeric",
                              month: "short",
                              timeZone: "UTC",
                            })}{" "}
                            ·{" "}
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
                            t.type === "TRANSFER" && "text-muted-foreground",
                          )}
                        >
                          {t.type === "INCOME" ? "+" : t.type === "EXPENSE" ? "−" : ""}
                          {money(t.amount)}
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

            <div className="grid content-start gap-4 lg:col-span-2">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center justify-between gap-2 text-base">
                    Budgets du mois
                    {budgets.items.length > 0 && (
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-xs font-medium",
                          budgetRatio > 100
                            ? "bg-red-500/15 text-red-700 dark:text-red-400"
                            : budgetRatio >= 80
                              ? "bg-amber-500/15 text-amber-700 dark:text-amber-400"
                              : "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400",
                        )}
                      >
                        {budgetRatio} % utilisé
                      </span>
                    )}
                  </CardTitle>
                </CardHeader>
                <CardContent className="grid gap-4">
                  {budgetRows.length === 0 ? (
                    <div className="grid justify-items-start gap-2">
                      <p className="text-muted-foreground flex items-center gap-2 text-sm">
                        <PiggyBank className="size-4" /> Aucun budget défini ce mois-ci.
                      </p>
                      <Link
                        href="/budgets"
                        className={buttonVariants({ variant: "outline", size: "sm" })}
                      >
                        Créer un budget
                      </Link>
                    </div>
                  ) : (
                    budgetRows.map((b) => (
                      <div key={b.id} className="grid gap-1.5 text-sm">
                        <div className="flex items-center justify-between gap-2">
                          <span className="flex min-w-0 items-center gap-2 font-medium">
                            <CategoryIcon
                              name={b.category.icon}
                              color={b.category.color}
                              className="flex size-6 shrink-0 items-center justify-center rounded-md [&_svg]:size-3.5"
                            />
                            <span className="truncate">{b.category.name}</span>
                          </span>
                          <span className={cn("text-xs tabular-nums", STATUS[b.status].text)}>
                            {money(b.spent)} / {money(b.available)}
                          </span>
                        </div>
                        <Progress
                          locale="fr-FR"
                          value={Math.min(100, Math.round(b.ratio * 100))}
                          aria-label={`${b.category.name} : ${Math.round(b.ratio * 100)} % du budget`}
                          className={cn("[&_[data-slot=progress-track]]:h-2", STATUS[b.status].bar)}
                        />
                      </div>
                    ))
                  )}
                  {budgetRows.length > 0 && (
                    <Link
                      href="/budgets"
                      className="text-muted-foreground flex items-center gap-1 text-sm hover:underline"
                    >
                      Voir les budgets <ArrowRight className="size-3.5" />
                    </Link>
                  )}
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-base">Prochaines échéances</CardTitle>
                  <CardDescription>30 prochains jours</CardDescription>
                </CardHeader>
                <CardContent className="grid gap-3">
                  {upcoming.length === 0 ? (
                    <p className="text-muted-foreground text-sm">Aucune échéance à venir.</p>
                  ) : (
                    <ul className="grid gap-3">
                      {upcoming.map((u) => (
                        <li key={u.key} className="flex items-center gap-3 text-sm">
                          <span className="bg-muted flex size-9 shrink-0 flex-col items-center justify-center rounded-lg leading-none">
                            <span className="text-sm font-semibold">
                              {u.date.toLocaleDateString("fr-FR", {
                                day: "numeric",
                                timeZone: "UTC",
                              })}
                            </span>
                            <span className="text-muted-foreground text-[10px] uppercase">
                              {u.date
                                .toLocaleDateString("fr-FR", { month: "short", timeZone: "UTC" })
                                .replace(".", "")}
                            </span>
                          </span>
                          <span className="min-w-0 flex-1 truncate font-medium">
                            {u.rule.description}
                          </span>
                          <span
                            className={cn(
                              "whitespace-nowrap tabular-nums",
                              u.rule.type === "INCOME"
                                ? "text-emerald-600 dark:text-emerald-400"
                                : "text-muted-foreground",
                            )}
                          >
                            {u.rule.type === "INCOME" ? "+" : u.rule.type === "EXPENSE" ? "−" : ""}
                            {money(u.rule.amount)}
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
          </div>
        </>
      )}
    </>
  )
}
