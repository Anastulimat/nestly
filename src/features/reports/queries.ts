import "server-only"
import { Prisma } from "@/generated/prisma/client"
import { getAccountsWithBalances } from "@/features/accounts/queries"
import { addMonths, monthKey } from "@/features/budgets/month"
import { db } from "@/lib/db"
import type { Period } from "./period"

const round = (n: number) => Math.round(n * 100) / 100
const day = (d: Date) => d.toISOString().slice(0, 10)

/** Condition SQL : compte visible de l'utilisateur (communs + siens). */
const visibleSql = (userId: string) => Prisma.sql`(a."isShared" OR a."ownerId" = ${userId})`

/** Filtre Prisma équivalent. */
const visibleWhere = (userId: string): Prisma.AccountWhereInput => ({
  OR: [{ isShared: true }, { ownerId: userId }],
})

/** Revenus et dépenses par mois sur [from, to[ (les virements sont exclus). */
export async function getMonthlyFlows(
  householdId: string,
  userId: string,
  from: Date,
  to: Date,
  memberId?: string,
) {
  const rows = await db.$queryRaw<{ month: string; type: "INCOME" | "EXPENSE"; total: number }[]>`
    SELECT to_char(t.date, 'YYYY-MM') AS month, t.type::text AS type, SUM(t.amount)::float8 AS total
    FROM transactions t
    JOIN accounts a ON a.id = t."accountId"
    WHERE t."householdId" = ${householdId}
      AND t.type IN ('INCOME', 'EXPENSE')
      AND t.date >= ${day(from)}::date AND t.date < ${day(to)}::date
      AND ${visibleSql(userId)}
      ${memberId ? Prisma.sql`AND t."createdById" = ${memberId}` : Prisma.empty}
    GROUP BY 1, 2`
  const flows = new Map<string, { income: number; expense: number }>()
  for (const r of rows) {
    const f = flows.get(r.month) ?? { income: 0, expense: 0 }
    if (r.type === "INCOME") f.income = round(r.total)
    else f.expense = round(r.total)
    flows.set(r.month, f)
  }
  return flows
}

/** Dépenses de chaque jour d'un mois (virements exclus) : un montant par jour, 0 si aucune dépense. */
export async function getDailyExpenses(
  householdId: string,
  userId: string,
  month: Date,
  memberId?: string,
) {
  const next = addMonths(month, 1)
  const rows = await db.$queryRaw<{ day: number; total: number }[]>`
    SELECT EXTRACT(DAY FROM t.date)::int AS day, SUM(t.amount)::float8 AS total
    FROM transactions t
    JOIN accounts a ON a.id = t."accountId"
    WHERE t."householdId" = ${householdId}
      AND t.type = 'EXPENSE'
      AND t.date >= ${day(month)}::date AND t.date < ${day(next)}::date
      AND ${visibleSql(userId)}
      ${memberId ? Prisma.sql`AND t."createdById" = ${memberId}` : Prisma.empty}
    GROUP BY 1`
  const byDay = new Map(rows.map((r) => [r.day, round(r.total)]))
  const length = new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + 1, 0)).getUTCDate()
  return Array.from({ length }, (_, i) => ({ day: i + 1, total: byDay.get(i + 1) ?? 0 }))
}

/** Dépenses par catégorie sur [from, to[ (triées, avec part du total). */
export async function getCategoryBreakdown(
  householdId: string,
  userId: string,
  from: Date,
  to: Date,
  memberId?: string,
) {
  const [groups, categories] = await Promise.all([
    db.transaction.groupBy({
      by: ["categoryId"],
      where: {
        householdId,
        type: "EXPENSE",
        date: { gte: from, lt: to },
        account: visibleWhere(userId),
        ...(memberId ? { createdById: memberId } : {}),
      },
      _sum: { amount: true },
    }),
    db.category.findMany({
      where: { householdId, type: "EXPENSE" },
      select: { id: true, name: true, icon: true, color: true },
    }),
  ])
  const byId = new Map(categories.map((c) => [c.id, c]))
  const total = round(groups.reduce((s, g) => s + (g._sum.amount?.toNumber() ?? 0), 0))
  const items = groups
    .map((g) => {
      const c = g.categoryId ? byId.get(g.categoryId) : undefined
      const amount = round(g._sum.amount?.toNumber() ?? 0)
      return {
        id: g.categoryId ?? "none",
        name: c?.name ?? "Sans catégorie",
        icon: c?.icon ?? null,
        color: c?.color ?? "#94a3b8",
        total: amount,
        share: total > 0 ? amount / total : 0,
      }
    })
    .sort((a, b) => b.total - a.total)
  return { items, total }
}

/** Types de comptes regroupés : argent disponible au quotidien et épargne / placements. */
export const BALANCE_GROUPS = {
  available: ["CHECKING", "CASH", "CREDIT_CARD"],
  savings: ["SAVINGS", "INVESTMENT"],
} as const

/**
 * Solde (comptes visibles non archivés) à la fin de chacun des mois demandés :
 * solde actuel − flux des mois suivants (revenus, dépenses, virements entrants et sortants).
 * Calculé pour le total et pour chaque groupe (courant / épargne).
 */
export async function getBalanceSeries(householdId: string, userId: string, months: Date[]) {
  const [accounts, deltas] = await Promise.all([
    getAccountsWithBalances(householdId, userId),
    db.$queryRaw<{ month: string; type: string; delta: number }[]>`
      SELECT to_char(x.date, 'YYYY-MM') AS month, a.type::text AS type, SUM(x.delta)::float8 AS delta
      FROM (
        SELECT t.date, t."accountId" AS acc,
               CASE WHEN t.type = 'INCOME' THEN t.amount ELSE -t.amount END AS delta
        FROM transactions t
        WHERE t."householdId" = ${householdId} AND t.date >= ${day(addMonths(months[0], 1))}::date
        UNION ALL
        SELECT t.date, t."toAccountId", t.amount
        FROM transactions t
        WHERE t."householdId" = ${householdId} AND t.type = 'TRANSFER'
          AND t."toAccountId" IS NOT NULL AND t.date >= ${day(addMonths(months[0], 1))}::date
      ) x
      JOIN accounts a ON a.id = x.acc
      WHERE a."isArchived" = false AND ${visibleSql(userId)}
      GROUP BY 1, 2`,
  ])
  const active = accounts.filter((a) => !a.isArchived)

  /** Solde actuel et courbe pour un ensemble de types de comptes. */
  const build = (types: readonly string[] | null) => {
    const inGroup = (t: string) => !types || types.includes(t)
    const current = active
      .filter((a) => inGroup(a.type))
      .reduce((s, a) => s + a.balance.toNumber(), 0)
    const byMonth = new Map<string, number>()
    for (const d of deltas)
      if (inGroup(d.type)) byMonth.set(d.month, (byMonth.get(d.month) ?? 0) + d.delta)
    return {
      current: round(current),
      series: months.map((m) => {
        const after = [...byMonth].filter(([k]) => k > monthKey(m)).reduce((s, [, v]) => s + v, 0)
        return { month: m, balance: round(current - after) }
      }),
    }
  }

  /** Solde actuel d'un groupe de types, réparti entre comptes communs et privés. */
  const split = (types: readonly string[] | null) => {
    const sum = (shared: boolean) =>
      round(
        active
          .filter((a) => a.isShared === shared && (!types || types.includes(a.type)))
          .reduce((s, a) => s + a.balance.toNumber(), 0),
      )
    return { shared: sum(true), private: sum(false) }
  }

  return {
    ...build(null),
    split: split(null),
    available: { ...build(BALANCE_GROUPS.available), split: split(BALANCE_GROUPS.available) },
    savings: { ...build(BALANCE_GROUPS.savings), split: split(BALANCE_GROUPS.savings) },
  }
}

export async function getTopExpenses(
  householdId: string,
  userId: string,
  from: Date,
  to: Date,
  memberId?: string,
  take = 5,
) {
  const rows = await db.transaction.findMany({
    where: {
      householdId,
      type: "EXPENSE",
      date: { gte: from, lt: to },
      account: visibleWhere(userId),
      ...(memberId ? { createdById: memberId } : {}),
    },
    orderBy: [{ amount: "desc" }, { date: "desc" }],
    take,
    select: {
      id: true,
      date: true,
      description: true,
      amount: true,
      category: { select: { name: true, icon: true, color: true } },
    },
  })
  return rows.map((r) => ({
    id: r.id,
    date: r.date,
    description: r.description,
    amount: r.amount.toNumber(),
    category: r.category?.name ?? null,
    categoryIcon: r.category?.icon ?? null,
    categoryColor: r.category?.color ?? null,
  }))
}

const sumFlows = (flows: Map<string, { income: number; expense: number }>) => {
  let income = 0
  let expense = 0
  for (const f of flows.values()) {
    income += f.income
    expense += f.expense
  }
  return totals(round(income), round(expense))
}

const totals = (income: number, expense: number) => ({
  income,
  expense,
  net: round(income - expense),
  /** part des revenus épargnée ; null sans revenu */
  savingsRate: income > 0 ? (income - expense) / income : null,
})

export type Report = Awaited<ReturnType<typeof getReport>>

/** Rapport complet d'une période (mois ou année), éventuellement limité à un membre. */
export async function getReport(
  householdId: string,
  userId: string,
  period: Period,
  memberId?: string,
) {
  const chartFrom = period.chartMonths[0]
  const chartTo = addMonths(period.chartMonths[11], 1)
  const [flows, prevFlows, categories, prevCategories, top] = await Promise.all([
    getMonthlyFlows(householdId, userId, chartFrom, chartTo, memberId),
    getMonthlyFlows(householdId, userId, period.prevFrom, period.prevTo, memberId),
    getCategoryBreakdown(householdId, userId, period.from, period.to, memberId),
    getCategoryBreakdown(householdId, userId, period.prevFrom, period.prevTo, memberId),
    getTopExpenses(householdId, userId, period.from, period.to, memberId),
  ])

  // totaux de la période = somme des mois qu'elle couvre
  const inPeriod = new Map(
    [...flows].filter(([k]) => k >= monthKey(period.from) && k < monthKey(period.to)),
  )
  const prevById = new Map(prevCategories.items.map((c) => [c.id, c.total]))

  return {
    totals: sumFlows(inPeriod),
    previous: sumFlows(prevFlows),
    months: period.chartMonths.map((m) => ({
      month: m,
      ...(flows.get(monthKey(m)) ?? { income: 0, expense: 0 }),
    })),
    categories: categories.items.map((c) => ({ ...c, previous: prevById.get(c.id) ?? 0 })),
    expenseTotal: categories.total,
    topExpenses: top,
  }
}
