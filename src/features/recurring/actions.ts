"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"
import { visibleAccountsWhere } from "@/features/accounts/queries"
import { todayUtc } from "@/features/goals/projection"
import { zodErrors, type ActionState } from "@/lib/action"
import { db } from "@/lib/db"
import { requireMembership } from "@/server/auth"
import { visibleRulesWhere } from "./queries"
import { firstOnOrAfter } from "./schedule"
import { ruleSchema } from "./schemas"

const refresh = () => {
  for (const p of ["/recurring", "/transactions", "/accounts", "/dashboard", "/budgets"])
    revalidatePath(p)
}

type Parsed = z.infer<typeof ruleSchema>

/** Comptes visibles et actifs (sauf ceux déjà utilisés par la règle) ; catégorie du foyer et du bon type. */
async function validateRefs(
  householdId: string,
  userId: string,
  d: Parsed,
  keep: { accountId?: string; toAccountId?: string | null } = {},
): Promise<ActionState> {
  const check = async (id: string, kept?: string | null) =>
    !!(await db.account.findFirst({
      where: {
        id,
        ...(id === kept ? {} : { isArchived: false }),
        ...visibleAccountsWhere(householdId, userId),
      },
      select: { id: true },
    }))
  if (!(await check(d.accountId, keep.accountId)))
    return {
      error: "Compte introuvable ou archivé.",
      fieldErrors: { accountId: ["Compte invalide"] },
    }
  if (d.type === "TRANSFER" && d.toAccountId && !(await check(d.toAccountId, keep.toAccountId)))
    return {
      error: "Compte destination introuvable ou archivé.",
      fieldErrors: { toAccountId: ["Compte invalide"] },
    }
  if (d.type !== "TRANSFER" && d.categoryId) {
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

/** Un virement n'a pas de catégorie ; une dépense / un revenu n'a pas de compte destination. */
function ruleData(d: Parsed) {
  const transfer = d.type === "TRANSFER"
  return {
    type: d.type,
    amount: d.amount,
    description: d.description,
    frequency: d.frequency,
    startDate: new Date(d.startDate),
    endDate: d.endDate ? new Date(d.endDate) : null,
    accountId: d.accountId,
    toAccountId: transfer ? (d.toAccountId ?? null) : null,
    categoryId: transfer ? null : (d.categoryId ?? null),
  }
}

export async function createRuleAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const { user, householdId } = await requireMembership("MEMBER")
  const parsed = ruleSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return zodErrors(parsed.error)
  const invalid = await validateRefs(householdId, user.id, parsed.data)
  if (invalid) return invalid

  const data = ruleData(parsed.data)
  // pas de rétro-génération : la première occurrence est celle du jour ou la suivante
  const nextRunDate = firstOnOrAfter(data.startDate, data.frequency, todayUtc())
  if (data.endDate && nextRunDate.getTime() > data.endDate.getTime())
    return {
      error: "La date de fin est déjà passée : aucune échéance à venir.",
      fieldErrors: { endDate: ["Date de fin dépassée"] },
    }
  await db.recurringRule.create({
    data: { ...data, householdId, createdById: user.id, nextRunDate },
  })
  refresh()
  return { success: "Récurrence créée." }
}

export async function updateRuleAction(
  id: string,
  _: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { user, householdId } = await requireMembership("MEMBER")
  const rule = await db.recurringRule.findFirst({
    where: { id, ...visibleRulesWhere(householdId, user.id) },
  })
  if (!rule) return { error: "Récurrence introuvable." }
  const parsed = ruleSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return zodErrors(parsed.error)
  const invalid = await validateRefs(householdId, user.id, parsed.data, {
    accountId: rule.accountId,
    toAccountId: rule.toAccountId,
  })
  if (invalid) return invalid

  const data = ruleData(parsed.data)
  // le calendrier n'est recalculé que s'il change (sinon un rattrapage en attente serait perdu)
  const scheduleChanged =
    data.frequency !== rule.frequency || data.startDate.getTime() !== rule.startDate.getTime()
  const nextRunDate = scheduleChanged
    ? firstOnOrAfter(data.startDate, data.frequency, todayUtc())
    : rule.nextRunDate
  if (data.endDate && nextRunDate.getTime() > data.endDate.getTime())
    return {
      error: "La date de fin précède la prochaine échéance.",
      fieldErrors: { endDate: ["Date de fin trop proche"] },
    }
  await db.recurringRule.update({
    where: { id },
    // une règle terminée dont on repousse la fin redevient active
    data: { ...data, nextRunDate, ...(rule.isActive || !rule.endDate ? {} : { isActive: true }) },
  })
  refresh()
  return { success: "Récurrence mise à jour." }
}

/** Pause / reprise. À la reprise, la période en pause n'est pas rattrapée. */
export async function toggleRuleAction(formData: FormData): Promise<void> {
  const { user, householdId } = await requireMembership("MEMBER")
  const id = z.string().min(1).parse(formData.get("id"))
  const active = formData.get("active") === "true"
  const rule = await db.recurringRule.findFirst({
    where: { id, ...visibleRulesWhere(householdId, user.id) },
  })
  if (!rule) return
  if (!active) {
    await db.recurringRule.update({ where: { id }, data: { isActive: false } })
  } else {
    const nextRunDate = firstOnOrAfter(rule.startDate, rule.frequency, todayUtc())
    if (rule.endDate && nextRunDate.getTime() > rule.endDate.getTime()) return // terminée
    await db.recurringRule.update({ where: { id }, data: { isActive: true, nextRunDate } })
  }
  refresh()
}

export async function deleteRuleAction(id: string): Promise<ActionState> {
  const { user, householdId } = await requireMembership("MEMBER")
  const { count } = await db.recurringRule.deleteMany({
    where: { id, ...visibleRulesWhere(householdId, user.id) },
  })
  if (count === 0) return { error: "Récurrence introuvable." }
  refresh()
  return { success: "Récurrence supprimée." }
}
