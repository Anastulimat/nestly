import type { Metadata } from "next"
import Link from "next/link"
import { ArrowRight, CalendarClock, PencilLine, Pause, Play, Plus, Repeat } from "lucide-react"
import { EmptyState } from "@/components/empty-state"
import { PageHeader } from "@/components/page-header"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { visibleAccountsWhere } from "@/features/accounts/queries"
import { toggleRuleAction } from "@/features/recurring/actions"
import { RuleDelete } from "@/features/recurring/components/rule-delete"
import { RuleDialog } from "@/features/recurring/components/rule-dialog"
import {
  DEFAULT_HORIZON,
  getRecurring,
  HORIZONS,
  type RuleStatus,
} from "@/features/recurring/queries"
import { FREQUENCIES } from "@/features/recurring/schedule"
import { CategoryChip } from "@/lib/category-icons"
import { db } from "@/lib/db"
import { formatMoney } from "@/lib/money"
import { canWrite } from "@/lib/permissions"
import { cn } from "@/lib/utils"
import { requireMembership } from "@/server/auth"

export const metadata: Metadata = { title: "Récurrences" }

const fmtDay = (d: Date) =>
  d.toLocaleDateString("fr-FR", {
    weekday: "short",
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  })
const fmtDate = (d: Date) => d.toLocaleDateString("fr-FR", { timeZone: "UTC" })

const STATUS: Record<RuleStatus, { label: string; className: string } | null> = {
  active: null,
  paused: { label: "En pause", className: "" },
  ended: { label: "Terminée", className: "" },
  archived: { label: "Compte archivé", className: "border-amber-500/50 text-amber-600" },
}

const amountClass = (type: string) =>
  type === "INCOME"
    ? "text-emerald-600 dark:text-emerald-400"
    : type === "EXPENSE"
      ? "text-red-600 dark:text-red-400"
      : "text-muted-foreground"
const sign = (type: string) => (type === "INCOME" ? "+" : type === "EXPENSE" ? "−" : "")

export default async function RecurringPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const raw = await searchParams
  const asked = Number(raw.days)
  const horizon = (HORIZONS as readonly number[]).includes(asked) ? asked : DEFAULT_HORIZON

  const { user, membership, household, householdId } = await requireMembership()
  const writable = canWrite(membership.role)
  const cur = household.currency

  const [data, accounts, categories] = await Promise.all([
    getRecurring(householdId, user.id, horizon),
    db.account.findMany({
      where: visibleAccountsWhere(householdId, user.id),
      select: { id: true, name: true, color: true, isArchived: true },
      orderBy: { createdAt: "asc" },
    }),
    db.category.findMany({
      where: { householdId },
      select: { id: true, name: true, type: true, icon: true, color: true },
      orderBy: [{ type: "asc" }, { name: "asc" }],
    }),
  ])
  const activeAccounts = accounts.filter((a) => !a.isArchived)

  const addButton = (
    <RuleDialog
      accounts={activeAccounts}
      categories={categories}
      trigger={
        <Button disabled={activeAccounts.length === 0}>
          <Plus className="size-4" /> Nouvelle récurrence
        </Button>
      }
    />
  )

  return (
    <>
      <PageHeader
        title="Récurrences"
        description="Loyer, salaire, abonnements… créés automatiquement à chaque échéance."
        actions={writable && data.items.length > 0 ? addButton : undefined}
      />

      {data.items.length === 0 ? (
        <EmptyState
          icon={Repeat}
          title="Aucune récurrence"
          description={
            writable
              ? "Ajoutez vos opérations régulières : Nestly crée la transaction à chaque échéance."
              : "Aucune opération récurrente n'a été définie pour ce foyer."
          }
          action={writable && addButton}
        />
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            <Card>
              <CardHeader>
                <CardDescription>Revenus récurrents / mois</CardDescription>
                <CardTitle className="text-2xl text-emerald-600 tabular-nums dark:text-emerald-400">
                  {formatMoney(data.monthlyIncome, cur)}
                </CardTitle>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader>
                <CardDescription>Dépenses récurrentes / mois</CardDescription>
                <CardTitle className="text-2xl text-red-600 tabular-nums dark:text-red-400">
                  {formatMoney(data.monthlyExpense, cur)}
                </CardTitle>
              </CardHeader>
            </Card>
            <Card>
              <CardHeader>
                <CardDescription>Solde récurrent / mois</CardDescription>
                <CardTitle
                  className={cn(
                    "text-2xl tabular-nums",
                    data.monthlyIncome - data.monthlyExpense < 0 && "text-destructive",
                  )}
                >
                  {formatMoney(data.monthlyIncome - data.monthlyExpense, cur)}
                </CardTitle>
              </CardHeader>
            </Card>
          </div>

          <section className="grid gap-3" aria-labelledby="upcoming">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 id="upcoming" className="font-medium">
                Échéances à venir
              </h2>
              <nav aria-label="Période" className="bg-muted flex gap-1 rounded-lg p-1 text-sm">
                {HORIZONS.map((h) => (
                  <Link
                    key={h}
                    href={`/recurring?days=${h}`}
                    aria-current={h === horizon ? "page" : undefined}
                    className={cn(
                      "rounded-md px-3 py-1 font-medium",
                      h === horizon ? "bg-background shadow-sm" : "text-muted-foreground",
                    )}
                  >
                    {h} jours
                  </Link>
                ))}
              </nav>
            </div>
            {data.upcoming.length === 0 ? (
              <p className="text-muted-foreground rounded-xl border border-dashed p-6 text-center text-sm">
                Aucune échéance dans les {horizon} prochains jours.
              </p>
            ) : (
              <>
                <ul className="divide-y rounded-xl border">
                  {data.upcoming.map((u) => (
                    <li key={u.key} className="flex items-center gap-3 px-4 py-3">
                      <span className="text-muted-foreground w-32 shrink-0 text-sm capitalize">
                        {fmtDay(u.date)}
                      </span>
                      <span className="grid min-w-0 flex-1">
                        <span className="truncate font-medium">{u.rule.description}</span>
                        <span className="text-muted-foreground truncate text-xs">
                          {u.rule.type === "TRANSFER"
                            ? `${u.rule.accountName} → ${u.rule.toAccountName}`
                            : u.rule.accountName}
                        </span>
                      </span>
                      <span
                        className={cn(
                          "font-medium whitespace-nowrap tabular-nums",
                          amountClass(u.rule.type),
                        )}
                      >
                        {sign(u.rule.type)}
                        {formatMoney(u.rule.amount, cur)}
                      </span>
                    </li>
                  ))}
                </ul>
                <p className="text-muted-foreground text-sm">
                  {data.upcoming.length} échéance{data.upcoming.length > 1 ? "s" : ""} · à recevoir{" "}
                  <span className="text-emerald-600 tabular-nums dark:text-emerald-400">
                    {formatMoney(data.upcomingIncome, cur)}
                  </span>{" "}
                  · à payer{" "}
                  <span className="text-red-600 tabular-nums dark:text-red-400">
                    {formatMoney(data.upcomingExpense, cur)}
                  </span>
                </p>
              </>
            )}
          </section>

          <section className="grid gap-3" aria-labelledby="rules">
            <h2 id="rules" className="font-medium">
              Règles ({data.items.length})
            </h2>
            <ul className="divide-y rounded-xl border">
              {data.items.map((r) => {
                const status = STATUS[r.status]
                const dim = r.status === "paused" || r.status === "ended"
                return (
                  <li
                    key={r.id}
                    className={cn(
                      "flex flex-wrap items-center gap-3 px-4 py-3",
                      dim && "opacity-70",
                    )}
                  >
                    <span className="bg-muted text-muted-foreground flex size-8 shrink-0 items-center justify-center rounded-lg">
                      {r.type === "TRANSFER" ? (
                        <ArrowRight className="size-4" />
                      ) : (
                        <Repeat className="size-4" />
                      )}
                    </span>
                    <span className="grid min-w-0 flex-1 basis-48">
                      <span className="flex items-center gap-2 font-medium">
                        <span className="truncate">{r.description}</span>
                        {status && (
                          <Badge variant="outline" className={cn("font-normal", status.className)}>
                            {status.label}
                          </Badge>
                        )}
                      </span>
                      <span className="text-muted-foreground flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                        <span>
                          {FREQUENCIES[r.frequency].label} ·{" "}
                          {r.type === "TRANSFER"
                            ? `${r.accountName} → ${r.toAccountName}`
                            : r.accountName}
                        </span>
                        {r.category && (
                          <CategoryChip
                            name={r.category.name}
                            icon={r.category.icon}
                            color={r.category.color}
                          />
                        )}
                      </span>
                      <span className="text-muted-foreground flex items-center gap-1 text-xs">
                        <CalendarClock className="size-3" />
                        {r.status === "active" || r.status === "archived"
                          ? `Prochaine échéance ${fmtDate(r.nextRunDate)}`
                          : r.status === "ended"
                            ? `Terminée le ${fmtDate(r.endDate!)}`
                            : "Aucune échéance tant que la règle est en pause"}
                        {r.endDate && r.status !== "ended" && ` · fin le ${fmtDate(r.endDate)}`}
                      </span>
                    </span>
                    <span
                      className={cn(
                        "font-medium whitespace-nowrap tabular-nums",
                        amountClass(r.type),
                      )}
                    >
                      {sign(r.type)}
                      {formatMoney(r.amount, cur)}
                    </span>
                    {writable && (
                      <span className="flex items-center">
                        {r.status !== "ended" && (
                          <form action={toggleRuleAction}>
                            <input type="hidden" name="id" value={r.id} />
                            <input
                              type="hidden"
                              name="active"
                              value={r.status === "paused" ? "true" : "false"}
                            />
                            <Button
                              type="submit"
                              variant="ghost"
                              size="icon"
                              aria-label={
                                r.status === "paused"
                                  ? `Reprendre ${r.description}`
                                  : `Mettre en pause ${r.description}`
                              }
                            >
                              {r.status === "paused" ? (
                                <Play className="size-4" />
                              ) : (
                                <Pause className="size-4" />
                              )}
                            </Button>
                          </form>
                        )}
                        <RuleDialog
                          accounts={accounts}
                          categories={categories}
                          rule={{
                            id: r.id,
                            type: r.type,
                            amount: String(r.amount),
                            description: r.description,
                            frequency: r.frequency,
                            startDate: r.startDate.toISOString().slice(0, 10),
                            endDate: r.endDate?.toISOString().slice(0, 10) ?? null,
                            accountId: r.accountId,
                            toAccountId: r.toAccountId,
                            categoryId: r.categoryId,
                          }}
                          trigger={
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label={`Modifier ${r.description}`}
                            >
                              <PencilLine className="size-4" />
                            </Button>
                          }
                        />
                        <RuleDelete id={r.id} name={r.description} />
                      </span>
                    )}
                  </li>
                )
              })}
            </ul>
          </section>
        </>
      )}
    </>
  )
}
