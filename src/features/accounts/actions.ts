"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"
import { db } from "@/lib/db"
import { zodErrors, type ActionState } from "@/lib/action"
import { requireMembership } from "@/server/auth"
import { ACCOUNT_TYPE_COLORS } from "./colors"
import { accountSchema, transferSchema } from "./schemas"
import { visibleAccountsWhere } from "./queries"

const refresh = () => {
  revalidatePath("/accounts")
  revalidatePath("/dashboard")
}

/** Modification autorisée : propriétaire, ou administrateur pour un compte commun. */
async function findEditableAccount(id: string) {
  const { user, membership, householdId } = await requireMembership("MEMBER")
  const account = await db.account.findFirst({
    where: { id, ...visibleAccountsWhere(householdId, user.id) },
  })
  if (!account) return null
  const allowed = account.ownerId === user.id || (account.isShared && membership.role === "ADMIN")
  return allowed ? { account, userId: user.id } : null
}

export async function createAccountAction(
  _: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { user, householdId } = await requireMembership("MEMBER")
  const parsed = accountSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return zodErrors(parsed.error)
  const { visibility, ...data } = parsed.data
  await db.account.create({
    data: {
      ...data,
      color: ACCOUNT_TYPE_COLORS[data.type],
      householdId,
      ownerId: user.id,
      isShared: visibility === "shared",
    },
  })
  refresh()
  return { success: "Compte créé." }
}

export async function updateAccountAction(
  id: string,
  _: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const editable = await findEditableAccount(id)
  if (!editable) return { error: "Vous ne pouvez pas modifier ce compte." }
  const { account, userId } = editable
  const parsed = accountSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return zodErrors(parsed.error)
  const { visibility, ...data } = parsed.data
  await db.account.update({
    where: { id },
    // seul le propriétaire peut changer la visibilité (sinon un admin pourrait s'exclure d'un compte)
    data: {
      ...data,
      color: ACCOUNT_TYPE_COLORS[data.type],
      ...(account.ownerId === userId ? { isShared: visibility === "shared" } : {}),
    },
  })
  refresh()
  revalidatePath(`/accounts/${id}`)
  return { success: "Compte mis à jour." }
}

export async function setArchivedAction(formData: FormData) {
  const id = z.string().parse(formData.get("id"))
  const archived = formData.get("archived") === "true"
  if (!(await findEditableAccount(id))) return
  await db.account.update({ where: { id }, data: { isArchived: archived } })
  refresh()
  revalidatePath(`/accounts/${id}`)
}

export async function deleteAccountAction(id: string): Promise<ActionState> {
  if (!(await findEditableAccount(id))) return { error: "Vous ne pouvez pas supprimer ce compte." }
  const used = await db.transaction.count({
    where: { OR: [{ accountId: id }, { toAccountId: id }] },
  })
  if (used > 0) return { error: "Ce compte contient des transactions : archivez-le plutôt." }
  await db.account.delete({ where: { id } })
  refresh()
  return { success: "Compte supprimé." }
}

export async function transferAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const { user, householdId } = await requireMembership("MEMBER")
  const parsed = transferSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return zodErrors(parsed.error)
  const { fromId, toId, amount, date, description } = parsed.data

  const accounts = await db.account.findMany({
    where: {
      id: { in: [fromId, toId] },
      isArchived: false,
      ...visibleAccountsWhere(householdId, user.id),
    },
    select: { id: true, name: true, isShared: true },
  })
  const from = accounts.find((a) => a.id === fromId)
  const to = accounts.find((a) => a.id === toId)
  if (!from || !to) return { error: "Compte introuvable ou archivé." }

  await db.transaction.create({
    data: {
      householdId,
      type: "TRANSFER",
      accountId: fromId,
      toAccountId: toId,
      amount,
      date: new Date(date),
      // un compte privé ne doit pas apparaître dans le libellé, visible de tous les membres
      description:
        description ||
        (from.isShared && to.isShared ? `Virement ${from.name} → ${to.name}` : "Virement"),
      createdById: user.id,
    },
  })
  refresh()
  revalidatePath(`/accounts/${fromId}`)
  revalidatePath(`/accounts/${toId}`)
  return { success: "Virement effectué." }
}
