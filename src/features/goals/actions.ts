"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"
import { db } from "@/lib/db"
import { zodErrors, type ActionState } from "@/lib/action"
import { requireMembership } from "@/server/auth"
import { contributionSchema, goalSchema } from "./schemas"

const refresh = () => {
  revalidatePath("/goals")
  revalidatePath("/dashboard")
}

/** Un objectif ne peut être lié qu'à un compte commun du foyer (un compte privé ne doit pas fuiter). */
async function checkAccount(
  householdId: string,
  accountId: string | undefined,
  keep?: string | null,
) {
  if (!accountId || accountId === keep) return true
  const account = await db.account.findFirst({
    where: { id: accountId, householdId, isShared: true, isArchived: false },
    select: { id: true },
  })
  return !!account
}

/** `isCompleted` suit toujours le cumul des versements. */
async function syncCompleted(goalId: string) {
  const goal = await db.savingsGoal.findUnique({
    where: { id: goalId },
    select: { targetAmount: true, isCompleted: true },
  })
  if (!goal) return
  const sum = await db.goalContribution.aggregate({ where: { goalId }, _sum: { amount: true } })
  const completed = (sum._sum.amount?.toNumber() ?? 0) >= goal.targetAmount.toNumber()
  if (completed !== goal.isCompleted)
    await db.savingsGoal.update({ where: { id: goalId }, data: { isCompleted: completed } })
}

export async function createGoalAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const { householdId } = await requireMembership("MEMBER")
  const parsed = goalSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return zodErrors(parsed.error)
  const { targetDate, ...d } = parsed.data
  if (!(await checkAccount(householdId, d.accountId)))
    return { error: "Compte introuvable.", fieldErrors: { accountId: ["Compte invalide"] } }
  await db.savingsGoal.create({
    data: { ...d, householdId, targetDate: targetDate ? new Date(targetDate) : null },
  })
  refresh()
  return { success: "Objectif créé." }
}

export async function updateGoalAction(
  id: string,
  _: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { householdId } = await requireMembership("MEMBER")
  const goal = await db.savingsGoal.findFirst({ where: { id, householdId } })
  if (!goal) return { error: "Objectif introuvable." }
  const parsed = goalSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return zodErrors(parsed.error)
  const { targetDate, accountId, ...d } = parsed.data
  if (!(await checkAccount(householdId, accountId, goal.accountId)))
    return { error: "Compte introuvable.", fieldErrors: { accountId: ["Compte invalide"] } }
  await db.savingsGoal.update({
    where: { id },
    data: {
      ...d,
      accountId: accountId ?? null,
      targetDate: targetDate ? new Date(targetDate) : null,
    },
  })
  await syncCompleted(id)
  refresh()
  return { success: "Objectif mis à jour." }
}

export async function deleteGoalAction(id: string): Promise<ActionState> {
  const { householdId } = await requireMembership("MEMBER")
  const { count } = await db.savingsGoal.deleteMany({ where: { id, householdId } })
  if (count === 0) return { error: "Objectif introuvable." }
  refresh()
  return { success: "Objectif supprimé." }
}

export async function addContributionAction(
  _: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { householdId } = await requireMembership("MEMBER")
  const parsed = contributionSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return zodErrors(parsed.error)
  const { goalId, kind, amount, date, note } = parsed.data

  const goal = await db.savingsGoal.findFirst({ where: { id: goalId, householdId } })
  if (!goal) return { error: "Objectif introuvable." }

  if (kind === "withdraw") {
    const sum = await db.goalContribution.aggregate({ where: { goalId }, _sum: { amount: true } })
    const saved = sum._sum.amount?.toNumber() ?? 0
    if (Number(amount) > saved)
      return {
        error: "Le retrait dépasse le montant épargné.",
        fieldErrors: { amount: ["Montant supérieur à l'épargne"] },
      }
  }
  await db.goalContribution.create({
    data: {
      goalId,
      amount: kind === "withdraw" ? `-${amount}` : amount,
      date: new Date(date),
      note,
    },
  })
  await syncCompleted(goalId)
  refresh()
  return { success: kind === "withdraw" ? "Retrait enregistré." : "Versement enregistré." }
}

/** Utilisée comme `action` de formulaire : ne renvoie rien. */
export async function deleteContributionAction(formData: FormData): Promise<void> {
  const { householdId } = await requireMembership("MEMBER")
  const id = z.string().min(1).parse(formData.get("id"))
  const contribution = await db.goalContribution.findFirst({
    where: { id, goal: { householdId } },
    select: { goalId: true },
  })
  if (!contribution) return
  await db.goalContribution.delete({ where: { id } })
  await syncCompleted(contribution.goalId)
  refresh()
}
