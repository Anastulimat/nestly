import type { Metadata } from "next"
import Link from "next/link"
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Copy,
  PencilLine,
  PiggyBank,
  Plus,
  Repeat,
} from "lucide-react"
import { EmptyState } from "@/components/empty-state"
import { PageHeader } from "@/components/page-header"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card, CardAction, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { copyPreviousMonthAction } from "@/features/budgets/actions"
import { BudgetDelete } from "@/features/budgets/components/budget-delete"
import { BudgetSummary } from "@/features/budgets/components/budget-summary"
import { BudgetDialog } from "@/features/budgets/components/budget-dialog"
import { addMonths, monthKey, monthLabel, monthStart, resolveMonth } from "@/features/budgets/month"
import { countBudgets, getBudgetOverview, type BudgetItem } from "@/features/budgets/queries"
import { CategoryChip } from "@/lib/category-icons"
import { moneyNode } from "@/components/money"
import { canWrite } from "@/lib/permissions"
import { cn } from "@/lib/utils"
import { requireMembership } from "@/server/auth"

export const metadata: Metadata = { title: "Budgets" }

const STATUS: Record<BudgetItem["status"], { label: string; chip: string }> = {
  ok: { label: "Dans les clous", chip: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400" },
  warning: { label: "Bientôt atteint", chip: "bg-amber-500/15 text-amber-700 dark:text-amber-400" },
  over: { label: "Dépassé", chip: "bg-red-500/15 text-red-700 dark:text-red-400" },
}

const BAR: Record<BudgetItem["status"], string> = {
  ok: "[&_[data-slot=progress-indicator]]:bg-primary",
  warning: "[&_[data-slot=progress-indicator]]:bg-amber-500",
  over: "[&_[data-slot=progress-indicator]]:bg-red-500",
}

export default async function BudgetsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const raw = await searchParams
  const month = resolveMonth(raw.month)
  const { user, membership, household, householdId } = await requireMembership()
  const writable = canWrite(membership.role)
  const cur = household.currency

  const [overview, previousCount] = await Promise.all([
    getBudgetOverview(householdId, user.id, month),
    countBudgets(householdId, addMonths(month, -1)),
  ])
  const { items, unbudgeted, freeCategories } = overview

  const key = monthKey(month)
  const label = monthLabel(month)
  const isCurrent = key === monthKey(monthStart(new Date()))
  const prevHref = `/budgets?month=${monthKey(addMonths(month, -1))}`
  const nextHref = `/budgets?month=${monthKey(addMonths(month, 1))}`

  // avancement du mois (seulement pour le mois en cours ou passé)
  const now = new Date()
  const dim = new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + 1, 0)).getUTCDate()
  const today = monthStart(now)
  const elapsed =
    month.getTime() > today.getTime()
      ? null
      : month.getTime() < today.getTime()
        ? 1
        : now.getUTCDate() / dim
  const daysLeft = month.getTime() === today.getTime() ? dim - now.getUTCDate() + 1 : null
  const rank = { over: 0, warning: 1, ok: 2 }
  const sorted = [...items].sort((a, b) => rank[a.status] - rank[b.status] || b.ratio - a.ratio)

  const over = items.filter((i) => i.status === "over")
  const warning = items.filter((i) => i.status === "warning")

  // toutes les catégories de dépense du foyer (avec ou sans budget ce mois-ci)
  const existingNames = [...items.map((i) => i.category.name), ...freeCategories.map((c) => c.name)]

  const addButton = (
    <BudgetDialog
      month={key}
      monthLabel={label}
      categories={freeCategories}
      existingNames={existingNames}
      allowNewCategory
      trigger={
        <Button>
          <Plus className="size-4" /> Nouveau budget
        </Button>
      }
    />
  )
  const copyButton = previousCount > 0 && (
    <form action={copyPreviousMonthAction}>
      <input type="hidden" name="month" value={key} />
      <Button type="submit" variant="outline">
        <Copy className="size-4" /> Reprendre le mois précédent
      </Button>
    </form>
  )

  return (
    <>
      <PageHeader
        title="Budgets"
        description="Plafonds de dépenses mensuels par catégorie."
        actions={writable && items.length > 0 ? addButton : undefined}
      />

      <nav aria-label="Choix du mois" className="flex flex-wrap items-center gap-2">
        <Link
          href={prevHref}
          aria-label="Mois précédent"
          className={buttonVariants({ variant: "outline", size: "icon" })}
        >
          <ChevronLeft className="size-4" />
        </Link>
        <h2 className="min-w-40 text-center text-lg font-medium capitalize">{label}</h2>
        <Link
          href={nextHref}
          aria-label="Mois suivant"
          className={buttonVariants({ variant: "outline", size: "icon" })}
        >
          <ChevronRight className="size-4" />
        </Link>
        {!isCurrent && (
          <Link href="/budgets" className={buttonVariants({ variant: "ghost" })}>
            Mois en cours
          </Link>
        )}
      </nav>

      {items.length === 0 ? (
        <EmptyState
          icon={PiggyBank}
          title={`Aucun budget en ${label}`}
          description={
            writable
              ? "Fixez un plafond par catégorie pour suivre vos dépenses du mois."
              : "Aucun budget n'a été défini pour ce mois."
          }
          action={
            writable && (
              <div className="flex flex-wrap justify-center gap-2">
                {addButton}
                {copyButton}
              </div>
            )
          }
        />
      ) : (
        <>
          {(over.length > 0 || warning.length > 0) && (
            <div
              role="status"
              className={cn(
                "flex items-start gap-3 rounded-xl border p-4 text-sm",
                over.length > 0
                  ? "border-red-500/40 bg-red-500/10"
                  : "border-amber-500/40 bg-amber-500/10",
              )}
            >
              <AlertTriangle
                className={cn(
                  "mt-0.5 size-4 shrink-0",
                  over.length > 0 ? "text-red-600 dark:text-red-400" : "text-amber-600",
                )}
              />
              <div className="grid gap-1">
                {over.length > 0 && (
                  <p>
                    <strong>Budget dépassé :</strong>{" "}
                    {over.map((i, idx) => (
                      <span key={idx}>
                        {idx > 0 && ", "}
                        {i.category.name} (+{moneyNode(-i.remaining, cur)})
                      </span>
                    ))}
                  </p>
                )}
                {warning.length > 0 && (
                  <p>
                    <strong>Bientôt atteint :</strong>{" "}
                    {warning
                      .map((i) => `${i.category.name} (${Math.round(i.ratio * 100)} %)`)
                      .join(", ")}
                  </p>
                )}
              </div>
            </div>
          )}

          <BudgetSummary
            items={items}
            totalAvailable={overview.totalAvailable}
            totalSpent={overview.totalSpent}
            totalRemaining={overview.totalRemaining}
            currency={cur}
            elapsed={elapsed}
            daysLeft={daysLeft}
          />

          <p className="text-muted-foreground -mb-2 text-xs">
            Triés par urgence.
            {elapsed != null &&
              " Le trait sur la barre marque où vous devriez en être aujourd'hui."}
          </p>
          <div className="grid gap-4 md:grid-cols-2">
            {sorted.map((b) => {
              const pct = Math.round(b.ratio * 100)
              return (
                <Card
                  key={b.id}
                  className={cn(
                    b.status === "over" && "ring-2 ring-red-500/40",
                    b.status === "warning" && "ring-2 ring-amber-500/40",
                  )}
                >
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2 text-base">
                      <CategoryChip
                        name={b.category.name}
                        icon={b.category.icon}
                        color={b.category.color}
                      />
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-xs font-medium",
                          STATUS[b.status].chip,
                        )}
                      >
                        {STATUS[b.status].label}
                      </span>
                    </CardTitle>
                    {writable && (
                      <CardAction className="flex items-center">
                        <BudgetDialog
                          month={key}
                          monthLabel={label}
                          categories={[b.category]}
                          budget={{
                            categoryId: b.category.id,
                            amount: String(b.amount),
                            rollover: b.rollover,
                          }}
                          trigger={
                            <Button
                              variant="ghost"
                              size="icon"
                              aria-label={`Modifier le budget ${b.category.name}`}
                            >
                              <PencilLine className="size-4" />
                            </Button>
                          }
                        />
                        <BudgetDelete id={b.id} name={b.category.name} />
                      </CardAction>
                    )}
                  </CardHeader>
                  <CardContent className="grid gap-3">
                    <div className="flex items-baseline justify-between gap-2">
                      <span className="text-xl font-semibold tabular-nums">
                        {moneyNode(b.spent, cur)}
                      </span>
                      <span className="text-muted-foreground text-sm tabular-nums">
                        sur {moneyNode(b.available, cur)} · {pct} %
                      </span>
                    </div>
                    <div className="relative">
                      <Progress
                        locale="fr-FR"
                        value={Math.min(100, pct)}
                        aria-label={`${b.category.name} : ${pct} % du budget`}
                        className={cn("[&_[data-slot=progress-track]]:h-2.5", BAR[b.status])}
                      />
                      {elapsed != null && (
                        <span
                          aria-hidden
                          title="Où vous devriez en être aujourd'hui"
                          className="bg-foreground/60 absolute -top-1 h-4.5 w-0.5 rounded"
                          style={{ left: `${Math.min(100, elapsed * 100)}%` }}
                        />
                      )}
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                      <span
                        className={cn(
                          "tabular-nums",
                          b.status === "over"
                            ? "font-medium text-red-600 dark:text-red-400"
                            : b.status === "warning"
                              ? "font-medium text-amber-600"
                              : "text-muted-foreground",
                        )}
                      >
                        {b.remaining < 0 ? (
                          <>Dépassé de {moneyNode(-b.remaining, cur)}</>
                        ) : (
                          <>Reste {moneyNode(b.remaining, cur)}</>
                        )}
                      </span>
                      {b.rollover && (
                        <Badge variant="secondary" className="gap-1 font-normal">
                          <Repeat className="size-3" />
                          {b.carry > 0 ? <>{moneyNode(b.carry, cur)} reportés</> : "Report activé"}
                        </Badge>
                      )}
                    </div>
                  </CardContent>
                </Card>
              )
            })}
          </div>
        </>
      )}

      {unbudgeted.length > 0 && (
        <section className="grid gap-3" aria-labelledby="unbudgeted">
          <div className="grid gap-1">
            <h2 id="unbudgeted" className="font-medium">
              Dépenses hors budget
            </h2>
            <p className="text-muted-foreground text-sm">
              Catégories avec des dépenses en {label} mais sans budget.
            </p>
          </div>
          <ul className="divide-y rounded-xl border">
            {unbudgeted.map((u) => (
              <li key={u.category.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <CategoryChip
                  name={u.category.name}
                  icon={u.category.icon}
                  color={u.category.color}
                />
                <span className="flex items-center gap-3">
                  <span className="tabular-nums">{moneyNode(u.spent, cur)}</span>
                  {writable && (
                    <BudgetDialog
                      month={key}
                      monthLabel={label}
                      categories={[u.category]}
                      trigger={
                        <Button variant="outline" size="sm">
                          Définir un budget
                        </Button>
                      }
                    />
                  )}
                </span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {items.length > 0 && writable && previousCount > 0 && freeCategories.length > 0 && (
        <div>{copyButton}</div>
      )}
    </>
  )
}
