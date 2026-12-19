import type { Metadata } from "next"
import Link from "next/link"
import { ChevronLeft, ChevronRight, Download, FileText } from "lucide-react"
import { DailyBars, GroupedBars, ShareBars } from "@/components/charts"
import { PageHeader } from "@/components/page-header"
import { buttonVariants } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import {
  addMonths,
  monthKey,
  monthLabel,
  monthStart,
  parseMonthKey,
} from "@/features/budgets/month"
import { shortMonth } from "@/features/reports/period"
import { getDailyExpenses, getReport } from "@/features/reports/queries"
import { reportQuery, resolveReportRequest } from "@/features/reports/request"
import { CategoryChip } from "@/lib/category-icons"
import { moneyNode } from "@/components/money"
import { cn } from "@/lib/utils"
import { requireMembership } from "@/server/auth"

export const metadata: Metadata = { title: "Rapports" }

const pct = (n: number) => `${Math.round(n * 100)} %`

/** Variation en points de pourcentage ; null si la référence est nulle. */
function Delta({ now, before, goodWhenUp }: { now: number; before: number; goodWhenUp: boolean }) {
  if (before === 0)
    return <span className="text-muted-foreground text-xs">période précédente : —</span>
  const v = Math.round(((now - before) / Math.abs(before)) * 100)
  const good = v === 0 ? null : v > 0 === goodWhenUp
  return (
    <span
      className={cn(
        "text-xs",
        good === null
          ? "text-muted-foreground"
          : good
            ? "text-emerald-600 dark:text-emerald-400"
            : "text-red-600 dark:text-red-400",
      )}
    >
      {v > 0 ? "+" : ""}
      {v} % vs période précédente
    </span>
  )
}

export default async function ReportsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const raw = await searchParams
  const { user, household, householdId } = await requireMembership()
  const { period, members, member } = await resolveReportRequest(householdId, raw)
  const cur = household.currency
  const report = await getReport(householdId, user.id, period, member?.id)

  // graphique « jour par jour » : mois propre au graphique (?daily=AAAA-MM), indépendant de la période
  // du rapport ; par défaut le mois de la période, ou le mois en cours / le dernier mois de l'année
  const now = new Date()
  const defaultDaily =
    period.kind === "month"
      ? period.from
      : now >= period.from && now < period.to
        ? monthStart(now)
        : addMonths(period.to, -1)
  const rawDaily = typeof raw.daily === "string" ? raw.daily : undefined
  const dailyMonth = parseMonthKey(rawDaily) ?? defaultDaily
  const dailyExpenses = await getDailyExpenses(householdId, user.id, dailyMonth, member?.id)
  const dailyHref = (m: Date) =>
    `/reports?${(() => {
      const q = new URLSearchParams(reportQuery(period, member?.id ?? null))
      q.set("daily", monthKey(m))
      return q.toString()
    })()}`
  const dailyTotal = dailyExpenses.reduce((s, d) => s + d.total, 0)
  const dailyPeak = dailyExpenses.reduce((a, b) => (b.total > a.total ? b : a), dailyExpenses[0])
  const dayFormat = new Intl.DateTimeFormat("fr-FR", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  })

  const memberId = member?.id ?? null
  const href = (over: { period?: string; key?: string; member?: string | null }) => {
    const kind = over.period ?? period.kind
    return `/reports?${reportQuery({ kind, key: over.key ?? period.key }, over.member === undefined ? memberId : over.member)}`
  }
  // changement de granularité : on reste sur la même date
  const monthKeyNow = period.kind === "month" ? period.key : `${period.key}-01`
  const yearNow = period.key.slice(0, 4)

  // export CSV : mêmes bornes que le rapport (« to » inclus côté page transactions)
  const lastDay = new Date(period.to.getTime() - 86_400_000).toISOString().slice(0, 10)
  const csvQuery = new URLSearchParams({
    from: period.from.toISOString().slice(0, 10),
    to: lastDay,
    ...(memberId ? { member: memberId } : {}),
  }).toString()

  const t = report.totals
  const p = report.previous

  return (
    <>
      <PageHeader
        title="Rapports"
        description="Analysez vos revenus et vos dépenses par période."
        actions={
          <>
            <a
              href={`/transactions/export?${csvQuery}`}
              className={buttonVariants({ variant: "outline" })}
            >
              <Download className="size-4" /> Export CSV
            </a>
            <a
              href={`/reports/pdf?${reportQuery(period, memberId)}`}
              className={buttonVariants({ variant: "outline" })}
            >
              <FileText className="size-4" /> Rapport PDF
            </a>
          </>
        }
      />

      <div className="flex flex-wrap items-center gap-3">
        <nav aria-label="Granularité" className="bg-muted flex gap-1 rounded-lg p-1 text-sm">
          {(
            [
              ["month", "Mois", monthKeyNow.slice(0, 7)],
              ["year", "Année", yearNow],
            ] as const
          ).map(([kind, label, key]) => (
            <Link
              key={kind}
              href={href({ period: kind, key })}
              aria-current={period.kind === kind ? "page" : undefined}
              className={cn(
                "rounded-md px-3 py-1 font-medium",
                period.kind === kind ? "bg-background shadow-sm" : "text-muted-foreground",
              )}
            >
              {label}
            </Link>
          ))}
        </nav>
        <nav aria-label="Période" className="flex items-center gap-2">
          <Link
            href={href({ key: period.prevKey })}
            aria-label="Période précédente"
            className={buttonVariants({ variant: "outline", size: "icon" })}
          >
            <ChevronLeft className="size-4" />
          </Link>
          <h2 className="min-w-36 text-center text-lg font-medium capitalize">{period.label}</h2>
          <Link
            href={href({ key: period.nextKey })}
            aria-label="Période suivante"
            className={buttonVariants({ variant: "outline", size: "icon" })}
          >
            <ChevronRight className="size-4" />
          </Link>
        </nav>
        {members.length > 1 && (
          <nav
            aria-label="Membre"
            className="bg-muted ml-auto flex flex-wrap gap-1 rounded-lg p-1 text-sm"
          >
            {[{ id: null, name: "Tout le foyer" }, ...members].map((m) => (
              <Link
                key={m.id ?? "all"}
                href={href({ member: m.id })}
                aria-current={memberId === m.id ? "page" : undefined}
                className={cn(
                  "rounded-md px-3 py-1 font-medium",
                  memberId === m.id ? "bg-background shadow-sm" : "text-muted-foreground",
                )}
              >
                {m.name}
              </Link>
            ))}
          </nav>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader>
            <CardDescription>Revenus</CardDescription>
            <CardTitle className="text-2xl text-emerald-600 tabular-nums dark:text-emerald-400">
              {moneyNode(t.income, cur)}
            </CardTitle>
            <Delta now={t.income} before={p.income} goodWhenUp />
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Dépenses</CardDescription>
            <CardTitle className="text-2xl text-red-600 tabular-nums dark:text-red-400">
              {moneyNode(t.expense, cur)}
            </CardTitle>
            <Delta now={t.expense} before={p.expense} goodWhenUp={false} />
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Épargne nette</CardDescription>
            <CardTitle className={cn("text-2xl tabular-nums", t.net < 0 && "text-destructive")}>
              {moneyNode(t.net, cur)}
            </CardTitle>
            <Delta now={t.net} before={p.net} goodWhenUp />
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Taux d&apos;épargne</CardDescription>
            <CardTitle
              className={cn(
                "text-2xl tabular-nums",
                (t.savingsRate ?? 0) < 0 && "text-destructive",
              )}
            >
              {t.savingsRate === null ? "—" : pct(t.savingsRate)}
            </CardTitle>
            <span className="text-muted-foreground text-xs">part des revenus non dépensée</span>
          </CardHeader>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Revenus et dépenses</CardTitle>
          <CardDescription>
            {period.kind === "year"
              ? `Mois de ${period.label}`
              : "12 mois jusqu'à la période choisie"}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <GroupedBars
            width={900}
            currency={cur}
            title={`Revenus et dépenses mensuels, ${period.label}`}
            names={["Revenus", "Dépenses"]}
            data={report.months.map((m, i) => ({
              label: shortMonth(m.month, i === 0 || m.month.getUTCMonth() === 0),
              a: m.income,
              b: m.expense,
            }))}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Dépenses jour par jour</CardTitle>
          <CardDescription>
            {dailyTotal === 0 ? (
              "Aucune dépense ce mois-ci."
            ) : (
              <>
                Total : {moneyNode(dailyTotal, cur)} · jour le plus dépensier : {dailyPeak.day}{" "}
                {shortMonth(dailyMonth)} ({moneyNode(dailyPeak.total, cur)})
              </>
            )}
          </CardDescription>
          <CardAction>
            <nav aria-label="Mois du graphique" className="flex items-center gap-2">
              <Link
                href={dailyHref(addMonths(dailyMonth, -1))}
                aria-label="Mois précédent"
                className={buttonVariants({ variant: "outline", size: "icon-sm" })}
              >
                <ChevronLeft className="size-4" />
              </Link>
              <span className="min-w-28 text-center text-sm font-medium capitalize">
                {monthLabel(dailyMonth)}
              </span>
              <Link
                href={dailyHref(addMonths(dailyMonth, 1))}
                aria-label="Mois suivant"
                className={buttonVariants({ variant: "outline", size: "icon-sm" })}
              >
                <ChevronRight className="size-4" />
              </Link>
            </nav>
          </CardAction>
        </CardHeader>
        <CardContent>
          <DailyBars
            width={900}
            currency={cur}
            title={`Dépenses par jour, ${monthLabel(dailyMonth)}`}
            data={dailyExpenses.map((d) => ({
              day: d.day,
              label: dayFormat.format(
                new Date(Date.UTC(dailyMonth.getUTCFullYear(), dailyMonth.getUTCMonth(), d.day)),
              ),
              value: d.total,
            }))}
          />
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Dépenses par catégorie</CardTitle>
            <CardDescription>
              {report.categories.length === 0 ? (
                "Aucune dépense sur cette période."
              ) : (
                <>Total : {moneyNode(report.expenseTotal, cur)}</>
              )}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ShareBars
              currency={cur}
              data={report.categories.map((c) => ({
                id: c.id,
                label: c.name,
                icon: c.icon,
                value: c.total,
                color: c.color,
                share: c.share,
              }))}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Comparaison avec la période précédente</CardTitle>
            <CardDescription>Évolution des dépenses par catégorie</CardDescription>
          </CardHeader>
          <CardContent>
            {report.categories.length === 0 ? (
              <p className="text-muted-foreground text-sm">Rien à comparer.</p>
            ) : (
              <table className="w-full text-sm">
                <thead className="text-muted-foreground text-left">
                  <tr>
                    <th className="pb-2 font-medium">Catégorie</th>
                    <th className="pb-2 text-right font-medium">Avant</th>
                    <th className="pb-2 text-right font-medium">Variation</th>
                  </tr>
                </thead>
                <tbody className="divide-y tabular-nums">
                  {report.categories.map((c) => {
                    const diff = c.total - c.previous
                    return (
                      <tr key={c.id}>
                        <td className="py-2 pr-2">
                          <CategoryChip name={c.name} icon={c.icon} color={c.color} />
                        </td>
                        <td className="text-muted-foreground py-2 text-right">
                          {moneyNode(c.previous, cur)}
                        </td>
                        <td
                          className={cn(
                            "py-2 text-right font-medium",
                            diff > 0
                              ? "text-red-600 dark:text-red-400"
                              : diff < 0
                                ? "text-emerald-600 dark:text-emerald-400"
                                : "text-muted-foreground",
                          )}
                        >
                          {diff > 0 ? "+" : diff < 0 ? "−" : ""}
                          {moneyNode(Math.abs(diff), cur)}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            )}
          </CardContent>
        </Card>
      </div>

      {period.kind === "year" && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Détail mensuel</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="text-muted-foreground text-left">
                  <tr>
                    <th className="pb-2 font-medium">Mois</th>
                    <th className="pb-2 text-right font-medium">Revenus</th>
                    <th className="pb-2 text-right font-medium">Dépenses</th>
                    <th className="pb-2 text-right font-medium">Net</th>
                  </tr>
                </thead>
                <tbody className="divide-y tabular-nums">
                  {report.months.map((m) => {
                    const net = m.income - m.expense
                    return (
                      <tr key={m.month.toISOString()}>
                        <td className="py-2 capitalize">
                          {m.month.toLocaleDateString("fr-FR", { month: "long", timeZone: "UTC" })}
                        </td>
                        <td className="py-2 text-right">{moneyNode(m.income, cur)}</td>
                        <td className="py-2 text-right">{moneyNode(m.expense, cur)}</td>
                        <td
                          className={cn(
                            "py-2 text-right font-medium",
                            net < 0 && "text-destructive",
                          )}
                        >
                          {moneyNode(net, cur)}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </CardContent>
        </Card>
      )}

      {report.topExpenses.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Plus grosses dépenses</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="divide-y">
              {report.topExpenses.map((e) => (
                <li key={e.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <span className="grid min-w-0">
                    <span className="truncate font-medium">{e.description}</span>
                    <span className="text-muted-foreground mt-1 flex items-center gap-2 text-xs">
                      {e.date.toLocaleDateString("fr-FR", { timeZone: "UTC" })}
                      <CategoryChip
                        name={e.category ?? "Sans catégorie"}
                        icon={e.categoryIcon}
                        color={e.categoryColor}
                      />
                    </span>
                  </span>
                  <span className="font-medium whitespace-nowrap text-red-600 tabular-nums dark:text-red-400">
                    −{moneyNode(e.amount, cur)}
                  </span>
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      )}
    </>
  )
}
