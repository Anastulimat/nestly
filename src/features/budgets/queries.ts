import "server-only"
import { db } from "@/lib/db"
import { addMonths, monthKey } from "./month"

/** Nombre de mois remontés pour calculer les reports. */
const ROLLOVER_LOOKBACK = 12
/** Seuil d'alerte « presque atteint ». */
export const WARNING_RATIO = 0.8

const round = (n: number) => Math.round(n * 100) / 100

export type BudgetItem = {
  id: string
  amount: number
  rollover: boolean
  /** Reste du mois précédent reporté (0 si le report est désactivé). */
  carry: number
  available: number
  spent: number
  remaining: number
  /** dépensé / disponible (peut dépasser 1). */
  ratio: number
  status: "ok" | "warning" | "over"
  category: { id: string; name: string; icon: string | null; color: string | null }
}

export type UnbudgetedItem = {
  spent: number
  category: { id: string; name: string; icon: string | null; color: string | null }
}

/**
 * Budgets d'un mois avec dépenses réelles et reports.
 * Seules les dépenses des comptes visibles par l'utilisateur sont comptées
 * (un compte privé ne doit pas apparaître, même agrégé, dans les chiffres des autres).
 */
export async function getBudgetOverview(householdId: string, userId: string, month: Date) {
  const from = addMonths(month, -ROLLOVER_LOOKBACK)
  const end = addMonths(month, 1)
  const current = monthKey(month)

  const [budgets, spending, categories] = await Promise.all([
    db.budget.findMany({
      where: { householdId, month: { gte: from, lte: month } },
      select: { id: true, categoryId: true, month: true, amount: true, rollover: true },
    }),
    db.transaction.groupBy({
      by: ["categoryId", "date"],
      where: {
        householdId,
        type: "EXPENSE",
        categoryId: { not: null },
        date: { gte: from, lt: end },
        account: { OR: [{ isShared: true }, { ownerId: userId }] },
      },
      _sum: { amount: true },
    }),
    db.category.findMany({
      where: { householdId, type: "EXPENSE" },
      select: { id: true, name: true, icon: true, color: true },
      orderBy: { name: "asc" },
    }),
  ])

  // dépenses par catégorie et par mois
  const spent = new Map<string, number>()
  for (const s of spending) {
    const key = `${s.categoryId}|${monthKey(s.date)}`
    spent.set(key, (spent.get(key) ?? 0) + (s._sum.amount?.toNumber() ?? 0))
  }
  const spentIn = (categoryId: string, m: string) => spent.get(`${categoryId}|${m}`) ?? 0

  const byCategory = new Map<string, typeof budgets>()
  for (const b of budgets)
    byCategory.set(b.categoryId, [...(byCategory.get(b.categoryId) ?? []), b])
  const catById = new Map(categories.map((c) => [c.id, c]))

  const items: BudgetItem[] = []
  for (const [categoryId, list] of byCategory) {
    const category = catById.get(categoryId)
    if (!category) continue
    const byMonth = new Map(list.map((b) => [monthKey(b.month), b]))
    // Report : on avance mois par mois ; la chaîne est rompue par un mois sans budget.
    // Seul un reste positif est reporté (un dépassement n'est pas retranché au mois suivant).
    let carry = 0
    for (let i = -ROLLOVER_LOOKBACK; i <= 0; i++) {
      const m = addMonths(month, i)
      const b = byMonth.get(monthKey(m))
      if (!b) {
        carry = 0
        continue
      }
      const applied = b.rollover ? carry : 0
      const available = round(b.amount.toNumber() + applied)
      const spentNow = round(spentIn(categoryId, monthKey(m)))
      if (monthKey(m) === current) {
        const ratio = available > 0 ? spentNow / available : spentNow > 0 ? Infinity : 0
        items.push({
          id: b.id,
          amount: b.amount.toNumber(),
          rollover: b.rollover,
          carry: applied,
          available,
          spent: spentNow,
          remaining: round(available - spentNow),
          ratio,
          status: ratio > 1 ? "over" : ratio >= WARNING_RATIO ? "warning" : "ok",
          category,
        })
      }
      carry = Math.max(0, round(available - spentNow))
    }
  }
  items.sort((a, b) => b.ratio - a.ratio || a.category.name.localeCompare(b.category.name, "fr"))

  const budgeted = new Set(items.map((i) => i.category.id))
  const unbudgeted: UnbudgetedItem[] = categories
    .filter((c) => !budgeted.has(c.id))
    .map((category) => ({ category, spent: round(spentIn(category.id, current)) }))
    .filter((u) => u.spent > 0)
    .sort((a, b) => b.spent - a.spent)

  const totalAvailable = round(items.reduce((s, i) => s + i.available, 0))
  const totalSpent = round(items.reduce((s, i) => s + i.spent, 0))

  return {
    items,
    unbudgeted,
    totalAvailable,
    totalSpent,
    totalRemaining: round(totalAvailable - totalSpent),
    /** catégories de dépense encore sans budget ce mois-ci */
    freeCategories: categories.filter((c) => !budgeted.has(c.id)),
  }
}

export async function countBudgets(householdId: string, month: Date) {
  return db.budget.count({ where: { householdId, month } })
}
