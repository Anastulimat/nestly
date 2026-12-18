"use server"

import { revalidatePath } from "next/cache"
import { z } from "zod"
import type { Prisma } from "@/generated/prisma/client"
import { visibleAccountsWhere } from "@/features/accounts/queries"
import { zodErrors, type ActionState } from "@/lib/action"
import { db } from "@/lib/db"
import { formatMoney } from "@/lib/money"
import { requireMembership } from "@/server/auth"
import {
  computeMonthlyPayment,
  firstMonthInterest,
  monthlyRate,
  round2,
  splitPayments,
} from "./amortization"
import { debtSchema, paymentSchema } from "./schemas"

const refresh = (id?: string) => {
  for (const p of ["/debts", "/transactions", "/accounts", "/dashboard", "/budgets"])
    revalidatePath(p)
  if (id) revalidatePath(`/debts/${id}`)
}

/**
 * Recalcule la répartition capital / intérêts de TOUS les remboursements dans l'ordre
 * chronologique (indispensable si on en ajoute un antérieur, en supprime un ou modifie le prêt),
 * puis met à jour l'état « soldé ».
 */
async function recomputeSplits(tx: Prisma.TransactionClient, debtId: string) {
  const debt = await tx.debt.findUnique({
    where: { id: debtId },
    include: { payments: { orderBy: [{ date: "asc" }, { createdAt: "asc" }] } },
  })
  if (!debt) return
  const principal = debt.principal.toNumber()
  const splits = splitPayments(
    principal,
    debt.interestRate.toNumber(),
    debt.payments.map((p) => ({ amount: p.amount.toNumber() })),
  )
  for (const [i, p] of debt.payments.entries()) {
    const s = splits[i]
    if (
      p.principalPart.toNumber() !== s.principalPart ||
      p.interestPart.toNumber() !== s.interestPart
    )
      await tx.debtPayment.update({
        where: { id: p.id },
        data: { principalPart: s.principalPart, interestPart: s.interestPart },
      })
  }
  const remaining = splits.at(-1)?.balance ?? principal
  const closed = remaining <= 0.005
  if (closed !== debt.isClosed)
    await tx.debt.update({ where: { id: debtId }, data: { isClosed: closed } })
}

type Parsed = z.infer<typeof debtSchema>

/** Mensualité effective (calculée si vide) ; erreur si elle ne couvre pas les intérêts. */
function resolvePayment(d: Parsed): { payment: number } | { error: ActionState } {
  const principal = Number(d.principal)
  const rate = Number(d.interestRate)
  const payment = d.monthlyPayment
    ? Number(d.monthlyPayment)
    : computeMonthlyPayment(principal, rate, d.termMonths)
  const interest = firstMonthInterest(principal, rate)
  if (payment <= interest)
    return {
      error: {
        error: "La mensualité ne couvre pas les intérêts.",
        fieldErrors: {
          monthlyPayment: [`Doit dépasser les intérêts mensuels (${formatMoney(interest)})`],
        },
      },
    }
  return { payment }
}

function debtData(d: Parsed, monthlyPayment: number) {
  return {
    name: d.name,
    type: d.type,
    lender: d.lender ?? null,
    principal: d.principal,
    interestRate: d.interestRate,
    termMonths: d.termMonths,
    monthlyPayment,
    startDate: new Date(d.startDate),
  }
}

export async function createDebtAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const { householdId } = await requireMembership("MEMBER")
  const parsed = debtSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return zodErrors(parsed.error)
  const r = resolvePayment(parsed.data)
  if ("error" in r) return r.error
  await db.debt.create({ data: { ...debtData(parsed.data, r.payment), householdId } })
  refresh()
  return { success: "Crédit créé." }
}

export async function updateDebtAction(
  id: string,
  _: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { householdId } = await requireMembership("MEMBER")
  const debt = await db.debt.findFirst({ where: { id, householdId }, select: { id: true } })
  if (!debt) return { error: "Crédit introuvable." }
  const parsed = debtSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return zodErrors(parsed.error)
  const r = resolvePayment(parsed.data)
  if ("error" in r) return r.error
  await db.$transaction(async (tx) => {
    await tx.debt.update({ where: { id }, data: debtData(parsed.data, r.payment) })
    await recomputeSplits(tx, id)
  })
  refresh(id)
  return { success: "Crédit mis à jour." }
}

export async function deleteDebtAction(id: string): Promise<ActionState> {
  const { householdId } = await requireMembership("MEMBER")
  const { count } = await db.debt.deleteMany({ where: { id, householdId } })
  if (count === 0) return { error: "Crédit introuvable." }
  refresh()
  return { success: "Crédit supprimé." }
}

export async function addPaymentAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const { user, householdId } = await requireMembership("MEMBER")
  const parsed = paymentSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return zodErrors(parsed.error)
  const { debtId, amount, date, accountId } = parsed.data

  const debt = await db.debt.findFirst({
    where: { id: debtId, householdId },
    include: { payments: { select: { principalPart: true } } },
  })
  if (!debt) return { error: "Crédit introuvable." }
  const remaining = round2(
    debt.principal.toNumber() - debt.payments.reduce((s, p) => s + p.principalPart.toNumber(), 0),
  )
  if (remaining <= 0.005) return { error: "Ce crédit est déjà soldé." }
  // plafond : capital restant + intérêts du mois (solde de tout compte)
  const max = round2(remaining * (1 + monthlyRate(debt.interestRate.toNumber())))
  if (Number(amount) > max + 0.005)
    return {
      error: `Le montant dépasse ce qu'il reste à rembourser (${formatMoney(max)}).`,
      fieldErrors: { amount: [`Maximum ${formatMoney(max)}`] },
    }

  if (accountId) {
    const account = await db.account.findFirst({
      where: { id: accountId, isArchived: false, ...visibleAccountsWhere(householdId, user.id) },
      select: { id: true },
    })
    if (!account)
      return {
        error: "Compte introuvable ou archivé.",
        fieldErrors: { accountId: ["Compte invalide"] },
      }
  }

  await db.$transaction(async (tx) => {
    // avec un compte : la dépense est enregistrée dans les transactions et liée au remboursement
    const transaction = accountId
      ? await tx.transaction.create({
          data: {
            householdId,
            type: "EXPENSE",
            accountId,
            amount,
            date: new Date(date),
            description: `Remboursement ${debt.name}`,
            createdById: user.id,
          },
        })
      : null
    await tx.debtPayment.create({
      data: {
        debtId,
        accountId: accountId ?? null,
        transactionId: transaction?.id ?? null,
        amount,
        principalPart: 0,
        interestPart: 0,
        date: new Date(date),
      },
    })
    await recomputeSplits(tx, debtId)
  })
  refresh(debtId)
  return { success: "Remboursement enregistré." }
}

/** Utilisée comme `action` de formulaire : ne renvoie rien. */
export async function deletePaymentAction(formData: FormData): Promise<void> {
  const { user, householdId } = await requireMembership("MEMBER")
  const id = z.string().min(1).parse(formData.get("id"))
  const payment = await db.debtPayment.findFirst({
    where: { id, debt: { householdId } },
    select: { debtId: true, transactionId: true },
  })
  if (!payment) return
  await db.$transaction(async (tx) => {
    await tx.debtPayment.delete({ where: { id } })
    // la dépense liée disparaît aussi, si le compte est visible de l'utilisateur
    if (payment.transactionId)
      await tx.transaction.deleteMany({
        where: {
          id: payment.transactionId,
          householdId,
          account: { OR: [{ isShared: true }, { ownerId: user.id }] },
        },
      })
    await recomputeSplits(tx, payment.debtId)
  })
  refresh(payment.debtId)
}
