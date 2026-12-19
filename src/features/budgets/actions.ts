"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"
import { db } from "@/lib/db"
import { zodErrors, type ActionState } from "@/lib/action"
import { categorySchema } from "@/features/categories/schemas"
import { requireMembership } from "@/server/auth"
import { addMonths } from "./month"
import { budgetSchema, monthSchema, NEW_CATEGORY } from "./schemas"

const refresh = () => {
  revalidatePath("/budgets")
  revalidatePath("/dashboard")
}

const newCategorySchema = categorySchema.pick({ name: true, icon: true, color: true })

/** Crée ou met à jour le budget d'une catégorie de dépense pour un mois. */
export async function saveBudgetAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const { householdId } = await requireMembership("MEMBER")
  const parsed = budgetSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return zodErrors(parsed.error)
  const { categoryId, month, amount, rollover } = parsed.data

  // « Nouvelle catégorie » : on crée la catégorie de dépense puis son budget en une seule étape
  if (categoryId === NEW_CATEGORY) {
    const nc = newCategorySchema.safeParse({
      name: formData.get("newName"),
      icon: formData.get("newIcon"),
      color: formData.get("newColor"),
    })
    if (!nc.success) {
      const fe = z.flattenError(nc.error).fieldErrors
      return {
        error: "Veuillez corriger les champs en erreur.",
        fieldErrors: { newName: fe.name, newIcon: fe.icon, newColor: fe.color },
      }
    }
    const taken = await db.category.findFirst({
      where: {
        householdId,
        type: "EXPENSE",
        name: { equals: nc.data.name, mode: "insensitive" },
      },
      select: { id: true },
    })
    if (taken)
      return {
        error: "Cette catégorie existe déjà : choisissez-la dans la liste.",
        fieldErrors: { newName: ["Nom déjà utilisé"] },
      }
    await db.$transaction(async (tx) => {
      const created = await tx.category.create({
        data: { ...nc.data, type: "EXPENSE", householdId },
        select: { id: true },
      })
      await tx.budget.create({
        data: { householdId, categoryId: created.id, month, amount, rollover },
      })
    })
    for (const p of ["/settings/categories", "/transactions"]) revalidatePath(p)
    refresh()
    return { success: "Catégorie et budget créés." }
  }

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
