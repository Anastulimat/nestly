"use server"

import { revalidatePath } from "next/cache"
import { db } from "@/lib/db"
import { zodErrors, type ActionState } from "@/lib/action"
import { requireMembership } from "@/server/auth"
import { addMonths } from "./month"
import { budgetSchema, monthSchema } from "./schemas"

const refresh = () => {
  revalidatePath("/budgets")
  revalidatePath("/dashboard")
}

/** Crée ou met à jour le budget d'une catégorie de dépense pour un mois. */
export async function saveBudgetAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const { householdId } = await requireMembership("MEMBER")
  const parsed = budgetSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return zodErrors(parsed.error)
  const { categoryId, month, amount, rollover } = parsed.data

  const category = await db.category.findFirst({
    where: { id: categoryId, householdId, type: "EXPENSE" },
    select: { id: true },
  })
  if (!category)
    return {
      error: "Catégorie de dépense introuvable.",
      fieldErrors: { categoryId: ["Catégorie invalide"] },
    }

  await db.budget.upsert({
    where: { householdId_categoryId_month: { householdId, categoryId, month } },
    create: { householdId, categoryId, month, amount, rollover },
    update: { amount, rollover },
  })
  refresh()
  return { success: "Budget enregistré." }
}

export async function deleteBudgetAction(id: string): Promise<ActionState> {
  const { householdId } = await requireMembership("MEMBER")
  const { count } = await db.budget.deleteMany({ where: { id, householdId } })
  if (count === 0) return { error: "Budget introuvable." }
  refresh()
  return { success: "Budget supprimé." }
}

/** Reprend les budgets du mois précédent (sans écraser ceux qui existent déjà). */
export async function copyPreviousMonthAction(formData: FormData): Promise<void> {
  const { householdId } = await requireMembership("MEMBER")
  const month = monthSchema.safeParse(formData.get("month"))
  if (!month.success) return
  const previous = await db.budget.findMany({
    where: { householdId, month: addMonths(month.data, -1) },
    select: { categoryId: true, amount: true, rollover: true },
  })
  if (previous.length === 0) return
  await db.budget.createMany({
    data: previous.map((b) => ({ ...b, householdId, month: month.data })),
    skipDuplicates: true,
  })
  refresh()
}
