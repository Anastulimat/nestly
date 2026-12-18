import "server-only"
import { getAccountsWithBalances } from "@/features/accounts/queries"
import { db } from "@/lib/db"
import { todayUtc } from "@/features/goals/projection"
import { buildSchedule, round2, type ScheduleRow } from "./amortization"

type DebtWithPayments = NonNullable<Awaited<ReturnType<typeof loadDebt>>>

const loadDebt = (householdId: string, id: string) =>
  db.debt.findFirst({
    where: { id, householdId },
    include: { payments: { orderBy: [{ date: "asc" }, { createdAt: "asc" }] } },
  })

function summarize(d: DebtWithPayments, today: Date) {
  const principal = d.principal.toNumber()
  const monthlyPayment = d.monthlyPayment.toNumber()
  const repaidPrincipal = round2(d.payments.reduce((s, p) => s + p.principalPart.toNumber(), 0))
  const interestPaid = round2(d.payments.reduce((s, p) => s + p.interestPart.toNumber(), 0))
  const remaining = round2(Math.max(0, principal - repaidPrincipal))

  const schedule = buildSchedule({
    principal,
    annualRatePct: d.interestRate.toNumber(),
    termMonths: d.termMonths,
    monthlyPayment,
    startDate: d.startDate,
  })
  // une échéance est « payée » quand le capital réellement remboursé la couvre
  // (couvre aussi les remboursements anticipés et les mensualités irrégulières)
  const rows = schedule.map((row) => ({
    ...row,
    paid: repaidPrincipal >= row.cumulativePrincipal - 0.005,
  }))
  const next = rows.find((r) => !r.paid) ?? null

  return {
    id: d.id,
    name: d.name,
    type: d.type,
    lender: d.lender,
    principal,
    interestRate: d.interestRate.toNumber(),
    termMonths: d.termMonths,
    monthlyPayment,
    startDate: d.startDate,
    closed: remaining <= 0.005,
    repaidPrincipal,
    interestPaid,
    totalPaid: round2(repaidPrincipal + interestPaid),
    remaining,
    ratio: principal > 0 ? Math.min(1, repaidPrincipal / principal) : 0,
    rows,
    next,
    endDate: rows.at(-1)?.date ?? null,
    totalInterest: round2(rows.reduce((s, r) => s + r.interest, 0)),
    /** échéances passées dont le capital n'est pas encore couvert par un remboursement enregistré */
    overdueCount: rows.filter((r) => !r.paid && r.date.getTime() <= today.getTime()).length,
    payments: d.payments.map((p) => ({
      id: p.id,
      date: p.date,
      amount: p.amount.toNumber(),
      principalPart: p.principalPart.toNumber(),
      interestPart: p.interestPart.toNumber(),
      linked: p.transactionId !== null,
    })),
  }
}

export type DebtSummary = ReturnType<typeof summarize>
export type { ScheduleRow }

export async function getDebts(householdId: string) {
  const debts = await db.debt.findMany({
    where: { householdId },
    include: { payments: { orderBy: [{ date: "asc" }, { createdAt: "asc" }] } },
    orderBy: { createdAt: "asc" },
  })
  const today = todayUtc()
  const items = debts.map((d) => summarize(d, today))
  // dettes en cours d'abord, soldées à la fin
  items.sort((a, b) => Number(a.closed) - Number(b.closed))
  return items
}

export async function getDebt(householdId: string, id: string) {
  const d = await loadDebt(householdId, id)
  return d ? summarize(d, todayUtc()) : null
}

/**
 * Patrimoine net = comptes visibles non archivés − capital restant dû des dettes.
 * Les objectifs d'épargne ne sont pas comptés (ils ne déplacent pas d'argent entre comptes),
 * et les comptes privés des autres membres ne le sont pas non plus.
 */
export async function getNetWorth(householdId: string, userId: string) {
  const [accounts, debts] = await Promise.all([
    getAccountsWithBalances(householdId, userId),
    getDebts(householdId),
  ])
  const assets = round2(
    accounts.filter((a) => !a.isArchived).reduce((s, a) => s + a.balance.toNumber(), 0),
  )
  const liabilities = round2(debts.reduce((s, d) => s + d.remaining, 0))
  return { assets, liabilities, netWorth: round2(assets - liabilities), debts }
}
