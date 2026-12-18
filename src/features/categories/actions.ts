"use server"

import { revalidatePath } from "next/cache"
import { db } from "@/lib/db"
import { zodErrors, type ActionState } from "@/lib/action"
import { requireMembership } from "@/server/auth"
import { categorySchema, categoryUpdateSchema } from "./schemas"

const refresh = () => {
  for (const p of ["/settings/categories", "/transactions", "/budgets", "/dashboard"])
    revalidatePath(p)
}
const isDuplicate = (e: unknown) =>
  typeof e === "object" && e !== null && (e as { code?: string }).code === "P2002"

const DUPLICATE: ActionState = {
  error: "Cette catégorie existe déjà.",
  fieldErrors: { name: ["Nom déjà utilisé"] },
}

/** Unicité insensible à la casse (la contrainte SQL, elle, distingue « Test » de « test »). */
const nameTaken = (
  householdId: string,
  type: "INCOME" | "EXPENSE",
  name: string,
  exceptId?: string,
) =>
  db.category.findFirst({
    where: {
      householdId,
      type,
      name: { equals: name, mode: "insensitive" },
      ...(exceptId ? { id: { not: exceptId } } : {}),
    },
    select: { id: true },
  })

export async function createCategoryAction(
  _: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { householdId } = await requireMembership("MEMBER")
  const parsed = categorySchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return zodErrors(parsed.error)
  if (await nameTaken(householdId, parsed.data.type, parsed.data.name)) return DUPLICATE
  try {
    await db.category.create({ data: { ...parsed.data, householdId } })
  } catch (e) {
    if (isDuplicate(e))
      return { error: "Cette catégorie existe déjà.", fieldErrors: { name: ["Nom déjà utilisé"] } }
    throw e
  }
  refresh()
  return { success: "Catégorie créée." }
}

export async function updateCategoryAction(
  id: string,
  _: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { householdId } = await requireMembership("MEMBER")
  const existing = await db.category.findFirst({ where: { id, householdId } })
  if (!existing) return { error: "Catégorie introuvable." }
  const parsed = categoryUpdateSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return zodErrors(parsed.error)
  // le type ne change pas : il déterminerait le sens des opérations déjà classées
  const { name, icon, color } = parsed.data
  if (await nameTaken(householdId, existing.type, name, id)) return DUPLICATE
  try {
    await db.category.update({ where: { id }, data: { name, icon, color } })
  } catch (e) {
    if (isDuplicate(e))
      return { error: "Cette catégorie existe déjà.", fieldErrors: { name: ["Nom déjà utilisé"] } }
    throw e
  }
  refresh()
  return { success: "Catégorie mise à jour." }
}

export async function deleteCategoryAction(id: string): Promise<ActionState> {
  const { householdId } = await requireMembership("MEMBER")
  const existing = await db.category.findFirst({ where: { id, householdId } })
  if (!existing) return { error: "Catégorie introuvable." }
  await db.category.delete({ where: { id } }) // transactions → « sans catégorie », budgets supprimés
  refresh()
  return { success: "Catégorie supprimée." }
}
