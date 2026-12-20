"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"
import { db } from "@/lib/db"
import { zodErrors, type ActionState } from "@/lib/action"
import { requireMembership } from "@/server/auth"
import { visibleAccountsWhere } from "@/features/accounts/queries"
import { suggestCategoryId } from "@/server/categorize"
import { transactionSchema } from "./schemas"

const refresh = () => {
  for (const p of ["/transactions", "/accounts", "/dashboard", "/budgets"]) revalidatePath(p)
}

type Parsed = z.infer<typeof transactionSchema>

/** Vérifie compte (visible, actif) et catégorie (du foyer, même type) ; renvoie une erreur de champ sinon. */
async function validateRefs(
  householdId: string,
  userId: string,
  d: Parsed,
  keepAccountId?: string,
): Promise<ActionState> {
  const account = await db.account.findFirst({
    where: {
      id: d.accountId,
      ...(d.accountId === keepAccountId ? {} : { isArchived: false }),
      ...visibleAccountsWhere(householdId, userId),
    },
    select: { id: true },
  })
  if (!account)
    return {
      error: "Compte introuvable ou archivé.",
      fieldErrors: { accountId: ["Compte invalide"] },
    }
  if (d.categoryId) {
    const cat = await db.category.findFirst({
      where: { id: d.categoryId, householdId, type: d.type },
      select: { id: true },
    })
    if (!cat)
      return {
        error: "Catégorie invalide pour ce type d'opération.",
        fieldErrors: { categoryId: ["Catégorie invalide"] },
      }
  }
  return undefined
}

export async function createTransactionAction(
  _: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { user, householdId } = await requireMembership("MEMBER")
  const parsed = transactionSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return zodErrors(parsed.error)
  const invalid = await validateRefs(householdId, user.id, parsed.data)
  if (invalid) return invalid
  const { date, ...d } = parsed.data
  // sans catégorie choisie, les règles automatiques prennent le relais
  let auto: string | null = null
  if (!d.categoryId) auto = await suggestCategoryId(householdId, d.description, d.type)
  await db.transaction.create({
    data: {
      ...d,
      categoryId: d.categoryId ?? auto,
      date: new Date(date),
      householdId,
      createdById: user.id,
    },
  })
  refresh()
  if (auto) {
    const cat = await db.category.findUnique({ where: { id: auto }, select: { name: true } })
    return { success: `Transaction ajoutée, classée dans « ${cat?.name} » par une règle.` }
  }
  return { success: "Transaction ajoutée." }
}

/**
 * Transaction modifiable / supprimable : TOUS ses comptes doivent être visibles de l'utilisateur.
 * Sinon un membre pourrait supprimer un virement qui débite le compte privé d'un autre.
 */
async function findEditable(id: string, householdId: string, userId: string) {
  const visible = visibleAccountsWhere(householdId, userId)
  return db.transaction.findFirst({
    where: {
      id,
      householdId,
      account: visible,
      OR: [{ toAccountId: null }, { toAccount: visible }],
    },
  })
}

export async function updateTransactionAction(
  id: string,
  _: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { user, householdId } = await requireMembership("MEMBER")
  const existing = await findEditable(id, householdId, user.id)
  if (!existing) return { error: "Transaction introuvable." }
  if (existing.type === "TRANSFER")
    return { error: "Un virement ne se modifie pas : supprimez-le puis recréez-le." }
  const parsed = transactionSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return zodErrors(parsed.error)
  const invalid = await validateRefs(householdId, user.id, parsed.data, existing.accountId)
  if (invalid) return invalid
  const { date, categoryId, note, ...d } = parsed.data
  await db.transaction.update({
    where: { id },
    data: { ...d, date: new Date(date), categoryId: categoryId ?? null, note: note ?? null },
  })
  refresh()
  return { success: "Transaction mise à jour." }
}

export async function deleteTransactionAction(id: string): Promise<ActionState> {
  const { user, householdId } = await requireMembership("MEMBER")
  const existing = await findEditable(id, householdId, user.id)
  if (!existing) return { error: "Transaction introuvable." }
  await db.transaction.delete({ where: { id } })
  refresh()
  return { success: "Transaction supprimée." }
}
