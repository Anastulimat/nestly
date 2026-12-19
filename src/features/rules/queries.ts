import "server-only"
import { visibleAccountsWhere } from "@/features/accounts/queries"
import { db } from "@/lib/db"
import { matchRule, normalize, type Rule } from "./match"

export type Suggestion = {
  keyword: string
  /** description telle qu'écrite sur la transaction la plus récente */
  example: string
  type: "EXPENSE" | "INCOME"
  count: number
}

/**
 * Descriptions les plus fréquentes parmi les transactions sans catégorie que aucune règle ne couvre :
 * ce sont les meilleures candidates pour une nouvelle règle.
 */
export async function getSuggestions(
  householdId: string,
  userId: string,
  rules: Rule[],
  limit = 5,
): Promise<Suggestion[]> {
  const rows = await db.transaction.findMany({
    where: {
      householdId,
      categoryId: null,
      type: { in: ["EXPENSE", "INCOME"] },
      account: visibleAccountsWhere(householdId, userId),
    },
    select: { description: true, type: true },
    orderBy: { date: "desc" },
    take: 2000,
  })
  const groups = new Map<string, Suggestion>()
  for (const r of rows) {
    if (r.type === "TRANSFER") continue
    const keyword = normalize(r.description)
    if (keyword.length < 2 || matchRule(r.description, r.type, rules)) continue
    const key = `${r.type}|${keyword}`
    const g = groups.get(key)
    if (g) g.count++
    else groups.set(key, { keyword, example: r.description, type: r.type, count: 1 })
  }
  return [...groups.values()].sort((a, b) => b.count - a.count).slice(0, limit)
}
