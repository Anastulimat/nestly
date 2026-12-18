import "server-only"
import { db } from "@/lib/db"

const norm = (s: string) => s.toLowerCase().replace(/\s+/g, " ").trim()
const key = (date: string, amount: number, description: string) =>
  `${date}|${amount < 0 ? "EXPENSE" : "INCOME"}|${Math.abs(amount).toFixed(2)}|${norm(description)}`

/**
 * Doublons probables d'un fichier : même compte, même jour, même sens, même montant, même libellé
 * (insensible à la casse et aux espaces) qu'une transaction existante.
 *
 * On compte les occurrences : si la base contient 1 achat identique et que le fichier en contient 2
 * (deux cafés le même jour), seul le premier est signalé — le second est une vraie nouvelle ligne.
 */
export async function findDuplicates(
  householdId: string,
  accountId: string,
  rows: { date: string; amount: number; description: string }[],
): Promise<boolean[]> {
  const dates = rows.map((r) => r.date).sort()
  const existing = await db.transaction.findMany({
    where: {
      householdId,
      accountId,
      type: { in: ["INCOME", "EXPENSE"] },
      date: { gte: new Date(dates[0]), lte: new Date(dates[dates.length - 1]) },
    },
    select: { date: true, type: true, amount: true, description: true },
  })
  const budget = new Map<string, number>()
  for (const t of existing) {
    const k = key(
      t.date.toISOString().slice(0, 10),
      t.type === "EXPENSE" ? -t.amount.toNumber() : t.amount.toNumber(),
      t.description,
    )
    budget.set(k, (budget.get(k) ?? 0) + 1)
  }
  return rows.map((r) => {
    const k = key(r.date, r.amount, r.description)
    const left = budget.get(k) ?? 0
    if (left > 0) budget.set(k, left - 1)
    return left > 0
  })
}
