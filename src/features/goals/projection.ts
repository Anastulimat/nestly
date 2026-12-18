/** Calculs de progression et de projection d'un objectif d'épargne (fonctions pures). */

const DAY = 86_400_000
const MONTH_DAYS = 30.4375
/** Au-delà, la projection n'a plus de sens. */
const MAX_PROJECTION_MONTHS = 600

export type ProjectionStatus =
  /** objectif atteint */
  | "completed"
  /** la projection tombe avant (ou à) l'échéance */
  | "on-track"
  /** la projection dépasse l'échéance */
  | "late"
  /** échéance définie mais rythme insuffisant pour projeter */
  | "no-rate"
  /** projection disponible, pas d'échéance */
  | "projected"

export type Projection = {
  saved: number
  remaining: number
  /** 0–1 (plafonné à 1) */
  ratio: number
  /** épargne moyenne par mois depuis le premier versement ; null si nulle ou inconnue */
  monthlyRate: number | null
  projectedDate: Date | null
  /** versement mensuel nécessaire pour tenir l'échéance ; null sans échéance */
  requiredMonthly: number | null
  /** échéance dépassée alors que l'objectif n'est pas atteint */
  overdue: boolean
  status: ProjectionStatus
}

const round = (n: number) => Math.round(n * 100) / 100

export function projectGoal(input: {
  targetAmount: number
  contributions: { amount: number; date: Date }[]
  targetDate: Date | null
  /** minuit UTC du jour courant */
  today: Date
}): Projection {
  const { targetAmount, contributions, targetDate, today } = input
  const saved = round(contributions.reduce((s, c) => s + c.amount, 0))
  const remaining = round(Math.max(0, targetAmount - saved))
  const ratio = targetAmount > 0 ? Math.min(1, Math.max(0, saved / targetAmount)) : 0

  const monthsLeft = targetDate ? (targetDate.getTime() - today.getTime()) / DAY / MONTH_DAYS : null
  const overdue = remaining > 0 && targetDate !== null && targetDate.getTime() < today.getTime()
  const requiredMonthly =
    targetDate && remaining > 0
      ? round(monthsLeft! > 1 ? remaining / monthsLeft! : remaining) // dernier mois ou échéance passée : tout le reste
      : null

  if (remaining === 0)
    return {
      saved,
      remaining,
      ratio,
      monthlyRate: null,
      projectedDate: null,
      requiredMonthly: null,
      overdue: false,
      status: "completed",
    }

  // Rythme moyen : épargne nette / mois écoulés depuis le premier mouvement (au moins 1 mois,
  // pour ne pas extrapoler un premier versement isolé à un rythme démesuré).
  let monthlyRate: number | null = null
  if (contributions.length > 0 && saved > 0) {
    const first = Math.min(...contributions.map((c) => c.date.getTime()))
    const months = Math.max(1, (today.getTime() - first) / DAY / MONTH_DAYS)
    monthlyRate = round(saved / months)
  }

  let projectedDate: Date | null = null
  if (monthlyRate && monthlyRate > 0) {
    const monthsToGo = remaining / monthlyRate
    if (monthsToGo <= MAX_PROJECTION_MONTHS)
      projectedDate = new Date(today.getTime() + Math.ceil(monthsToGo * MONTH_DAYS) * DAY)
  }

  let status: ProjectionStatus
  if (targetDate) {
    status = !projectedDate
      ? "no-rate"
      : projectedDate.getTime() <= targetDate.getTime()
        ? "on-track"
        : "late"
  } else {
    status = projectedDate ? "projected" : "no-rate"
  }

  return { saved, remaining, ratio, monthlyRate, projectedDate, requiredMonthly, overdue, status }
}

/** Minuit UTC du jour courant (même convention que les dates des transactions). */
export const todayUtc = () => new Date(new Date().toLocaleDateString("sv-SE"))
