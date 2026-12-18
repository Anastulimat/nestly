/** Calculs d'amortissement d'un crédit à mensualités constantes (fonctions pures). */

/** Garde-fou : un échéancier ne dépasse jamais 100 ans. */
const MAX_ROWS = 1200

export const round2 = (n: number) => Math.round(n * 100) / 100

/** Taux mensuel à partir d'un taux annuel en %. */
export const monthlyRate = (annualPct: number) => annualPct / 1200

/** Mensualité d'un prêt amortissable (formule classique), arrondie au centime. */
export function computeMonthlyPayment(principal: number, annualPct: number, termMonths: number) {
  const r = monthlyRate(annualPct)
  if (r === 0) return round2(principal / termMonths)
  return round2((principal * r) / (1 - Math.pow(1 + r, -termMonths)))
}

/** Intérêts du premier mois : la mensualité doit les dépasser, sinon la dette ne diminue jamais. */
export const firstMonthInterest = (principal: number, annualPct: number) =>
  round2(principal * monthlyRate(annualPct))

/** Ajoute des mois en conservant le jour (ramené à la fin du mois si besoin : 31 jan → 28 fév). */
export function addMonthsClamped(date: Date, n: number) {
  const y = date.getUTCFullYear()
  const m = date.getUTCMonth() + n
  const lastDay = new Date(Date.UTC(y, m + 1, 0)).getUTCDate()
  return new Date(Date.UTC(y, m, Math.min(date.getUTCDate(), lastDay)))
}

export type ScheduleRow = {
  /** numéro de la mensualité (1 = un mois après la date de début) */
  n: number
  date: Date
  payment: number
  interest: number
  principal: number
  /** capital restant dû après cette mensualité */
  balance: number
  /** capital cumulé remboursé après cette mensualité */
  cumulativePrincipal: number
}

export function buildSchedule(input: {
  principal: number
  annualRatePct: number
  termMonths: number
  monthlyPayment: number
  startDate: Date
}): ScheduleRow[] {
  const { principal, annualRatePct, termMonths, monthlyPayment, startDate } = input
  const r = monthlyRate(annualRatePct)
  const rows: ScheduleRow[] = []
  let balance = principal
  let cumulative = 0

  if (monthlyPayment <= round2(balance * r)) return rows // jamais remboursé

  for (let n = 1; balance > 0.004 && n <= MAX_ROWS; n++) {
    const interest = round2(balance * r)
    let principalPart = Math.min(balance, round2(monthlyPayment - interest))
    // résidu d'arrondi (< 1 €) à l'échéance prévue : absorbé par la dernière mensualité
    if (n >= termMonths && balance - principalPart < 1) principalPart = balance
    balance = round2(balance - principalPart)
    cumulative = round2(cumulative + principalPart)
    rows.push({
      n,
      date: addMonthsClamped(startDate, n),
      payment: round2(principalPart + interest),
      interest,
      principal: principalPart,
      balance,
      cumulativePrincipal: cumulative,
    })
  }
  return rows
}

/**
 * Répartit des remboursements réels (triés par date) en capital et intérêts.
 * Intérêts du mois = capital restant × taux mensuel ; le reste amortit le capital.
 */
export function splitPayments(
  principal: number,
  annualRatePct: number,
  payments: { amount: number }[],
) {
  const r = monthlyRate(annualRatePct)
  let balance = principal
  return payments.map((p) => {
    const interest = Math.min(p.amount, round2(balance * r))
    const principalPart = Math.min(balance, round2(p.amount - interest))
    balance = round2(balance - principalPart)
    return { interestPart: round2(p.amount - principalPart), principalPart, balance }
  })
}
