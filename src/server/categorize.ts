import "server-only"
import { db } from "@/lib/db"
import { matchRule, type Rule } from "@/features/rules/match"

/** Règles du foyer (mot-clé normalisé + type de la catégorie visée). */
export async function loadRules(householdId: string): Promise<Rule[]> {
  const rules = await db.categoryRule.findMany({
    where: { householdId },
    select: { keyword: true, categoryId: true, category: { select: { type: true } } },
  })
  return rules.map((r) => ({ keyword: r.keyword, categoryId: r.categoryId, type: r.category.type }))
}

/** Catégorie suggérée pour une description, ou null. */
export async function suggestCategoryId(
  householdId: string,
  description: string,
  type: "EXPENSE" | "INCOME",
  rules?: Rule[],
) {
  return matchRule(description, type, rules ?? (await loadRules(householdId)))?.categoryId ?? null
}
