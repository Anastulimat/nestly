import "server-only"
import type { Prisma } from "@/generated/prisma/client"
import { todayUtc } from "@/features/goals/projection"
import { db } from "@/lib/db"
import { addDays, FREQUENCIES, occurrencesBetween } from "./schedule"

export const HORIZONS = [30, 60, 90] as const
export const DEFAULT_HORIZON = 60

const round = (n: number) => Math.round(n * 100) / 100

/** Une règle n'est visible que si TOUS ses comptes le sont (un compte privé ne doit pas fuiter). */
export const visibleRulesWhere = (
  householdId: string,
  userId: string,
): Prisma.RecurringRuleWhereInput => {
  const visible: Prisma.AccountWhereInput = { OR: [{ isShared: true }, { ownerId: userId }] }
  return {
    householdId,
    account: visible,
    OR: [{ toAccountId: null }, { toAccount: visible }],
  }
}

export type RuleStatus = "active" | "paused" | "ended" | "archived"

export async function getRecurring(householdId: string, userId: string, horizonDays: number) {
  const today = todayUtc()
  const until = addDays(today, horizonDays)

  const rules = await db.recurringRule.findMany({
    where: visibleRulesWhere(householdId, userId),
    include: {
      account: { select: { name: true, isArchived: true } },
      toAccount: { select: { name: true, isArchived: true } },
      category: { select: { name: true, icon: true, color: true } },
    },
    orderBy: [{ isActive: "desc" }, { nextRunDate: "asc" }],
  })

  const items = rules.map((r) => {
    const archived = r.account.isArchived || !!r.toAccount?.isArchived
    const finished = r.endDate !== null && r.endDate.getTime() < today.getTime() && !r.isActive
    const status: RuleStatus = finished
      ? "ended"
      : !r.isActive
        ? "paused"
        : archived
          ? "archived"
          : "active"
    return {
      id: r.id,
      type: r.type,
      amount: r.amount.toNumber(),
      description: r.description,
      frequency: r.frequency,
      startDate: r.startDate,
      endDate: r.endDate,
      nextRunDate: r.nextRunDate,
      accountId: r.accountId,
      toAccountId: r.toAccountId,
      categoryId: r.categoryId,
      accountName: r.account.name,
      toAccountName: r.toAccount?.name ?? null,
      category: r.category,
      status,
    }
  })

  // échéances à venir : règles actives dont les comptes sont actifs
  const upcoming = items
    .filter((r) => r.status === "active")
    .flatMap((r) =>
      occurrencesBetween(r, r.nextRunDate, until, 200)
        .filter((d) => d.getTime() >= today.getTime())
        .map((date) => ({ key: `${r.id}-${date.toISOString()}`, date, rule: r })),
    )
    .sort((a, b) => a.date.getTime() - b.date.getTime())

  const sum = (type: "INCOME" | "EXPENSE") =>
    round(upcoming.filter((u) => u.rule.type === type).reduce((s, u) => s + u.rule.amount, 0))

  // équivalent mensuel des règles actives (revenus / dépenses ; les virements sont neutres)
  const monthly = (type: "INCOME" | "EXPENSE") =>
    round(
      items
        .filter((r) => r.status === "active" && r.type === type)
        .reduce((s, r) => s + r.amount * FREQUENCIES[r.frequency].perMonth, 0),
    )

  return {
    items,
    upcoming,
    upcomingIncome: sum("INCOME"),
    upcomingExpense: sum("EXPENSE"),
    monthlyIncome: monthly("INCOME"),
    monthlyExpense: monthly("EXPENSE"),
  }
}
