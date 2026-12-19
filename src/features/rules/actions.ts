"use server"

import { revalidatePath } from "next/cache"
import { visibleAccountsWhere } from "@/features/accounts/queries"
import { zodErrors, type ActionState } from "@/lib/action"
import { db } from "@/lib/db"
import { requireMembership } from "@/server/auth"
import { loadRules, suggestCategoryId } from "@/server/categorize"
import { matchRule } from "./match"
import { ruleSchema } from "./schemas"

const refresh = () => {
  for (const p of ["/settings/categories", "/transactions", "/budgets", "/dashboard"])
    revalidatePath(p)
}
/** Plafond de règles par foyer : garde la correspondance rapide à chaque saisie. */
const MAX_RULES = 300

export async function createRuleAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const { householdId } = await requireMembership("MEMBER")
  const parsed = ruleSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return zodErrors(parsed.error)
  const { keyword, categoryId } = parsed.data
  const category = await db.category.findFirst({
    where: { id: categoryId, householdId },
    select: { id: true },
  })
  if (!category)
    return { error: "Catégorie introuvable.", fieldErrors: { categoryId: ["Catégorie invalide"] } }
  if ((await db.categoryRule.count({ where: { householdId } })) >= MAX_RULES)
    return { error: `Limite de ${MAX_RULES} règles atteinte.` }
  const exists = await db.categoryRule.findUnique({
    where: { householdId_categoryId_keyword: { householdId, categoryId, keyword } },
    select: { id: true },
  })
  if (exists)
    return { error: "Cette règle existe déjà.", fieldErrors: { keyword: ["Règle déjà créée"] } }
  await db.categoryRule.create({ data: { householdId, categoryId, keyword } })
  refresh()
  return { success: "Règle créée." }
}

export async function updateRuleAction(
  id: string,
  _: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { householdId } = await requireMembership("MEMBER")
  const existing = await db.categoryRule.findFirst({ where: { id, householdId } })
  if (!existing) return { error: "Règle introuvable." }
  const parsed = ruleSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return zodErrors(parsed.error)
  const { keyword, categoryId } = parsed.data
  const category = await db.category.findFirst({
    where: { id: categoryId, householdId },
    select: { id: true },
  })
  if (!category)
    return { error: "Catégorie introuvable.", fieldErrors: { categoryId: ["Catégorie invalide"] } }
  const clash = await db.categoryRule.findFirst({
    where: { householdId, categoryId, keyword, id: { not: id } },
    select: { id: true },
  })
  if (clash)
    return { error: "Cette règle existe déjà.", fieldErrors: { keyword: ["Règle déjà créée"] } }
  await db.categoryRule.update({ where: { id }, data: { keyword, categoryId } })
  refresh()
  return { success: "Règle modifiée." }
}

export async function deleteRuleAction(id: string): Promise<ActionState> {
  const { householdId } = await requireMembership("MEMBER")
  const { count } = await db.categoryRule.deleteMany({ where: { id, householdId } })
  if (count === 0) return { error: "Règle introuvable." }
  refresh()
  return { success: "Règle supprimée." }
}

/** Suggestion en direct pendant la saisie d'une transaction (aucune écriture). */
export async function suggestCategoryAction(description: string, type: string) {
  const { householdId } = await requireMembership()
  if (type !== "EXPENSE" && type !== "INCOME") return null
  return suggestCategoryId(householdId, description.slice(0, 200), type)
}

/**
 * Applique les règles aux transactions existantes sans catégorie (comptes visibles de l'utilisateur
 * uniquement : on ne classe pas les opérations d'un compte privé qu'on ne voit pas).
 */
export async function applyRulesAction(): Promise<ActionState> {
  const { user, householdId } = await requireMembership("MEMBER")
  const rules = await loadRules(householdId)
  if (rules.length === 0) return { error: "Créez d'abord au moins une règle." }
  const pending = await db.transaction.findMany({
    where: {
      householdId,
      categoryId: null,
      type: { in: ["EXPENSE", "INCOME"] },
      account: visibleAccountsWhere(householdId, user.id),
    },
    select: { id: true, description: true, type: true },
    take: 5000,
  })
  const byCategory = new Map<string, string[]>()
  for (const t of pending) {
    if (t.type === "TRANSFER") continue
    const hit = matchRule(t.description, t.type, rules)
    if (hit) byCategory.set(hit.categoryId, [...(byCategory.get(hit.categoryId) ?? []), t.id])
  }
  let updated = 0
  for (const [categoryId, ids] of byCategory) {
    const { count } = await db.transaction.updateMany({
      where: { id: { in: ids }, householdId, categoryId: null },
      data: { categoryId },
    })
    updated += count
  }
  refresh()
  return {
    success:
      updated === 0
        ? "Aucune transaction sans catégorie ne correspond aux règles."
        : `${updated} transaction${updated > 1 ? "s" : ""} classée${updated > 1 ? "s" : ""}.`,
  }
}
