/** Calcul des occurrences d'une règle récurrente (fonctions pures, dates en UTC « à minuit »). */
import type { Frequency } from "@/generated/prisma/client"
import { addMonthsClamped } from "@/features/debts/amortization"

const DAY = 86_400_000

export const FREQUENCIES: Record<
  Frequency,
  { label: string; kind: "days" | "months"; step: number; perMonth: number }
> = {
  DAILY: { label: "Tous les jours", kind: "days", step: 1, perMonth: 365.25 / 12 },
  WEEKLY: { label: "Toutes les semaines", kind: "days", step: 7, perMonth: 52 / 12 },
  BIWEEKLY: { label: "Toutes les 2 semaines", kind: "days", step: 14, perMonth: 26 / 12 },
  MONTHLY: { label: "Tous les mois", kind: "months", step: 1, perMonth: 1 },
  QUARTERLY: { label: "Tous les trimestres", kind: "months", step: 3, perMonth: 1 / 3 },
  YEARLY: { label: "Tous les ans", kind: "months", step: 12, perMonth: 1 / 12 },
}

export const FREQUENCY_KEYS = Object.keys(FREQUENCIES) as [Frequency, ...Frequency[]]

/**
 * Occurrence n° `k` (0 = date de début). Les occurrences mensuelles sont toujours calculées
 * depuis la date de début : un prélèvement le 31 tombe le 28 février puis de nouveau le 31 mars.
 */
export function occurrenceAt(start: Date, freq: Frequency, k: number): Date {
  const f = FREQUENCIES[freq]
  return f.kind === "days"
    ? new Date(start.getTime() + k * f.step * DAY)
    : addMonthsClamped(start, k * f.step)
}

const monthsBetween = (a: Date, b: Date) =>
  (b.getUTCFullYear() - a.getUTCFullYear()) * 12 + (b.getUTCMonth() - a.getUTCMonth())

/** Numéro d'une occurrence (la date doit en être une). */
export function indexOf(start: Date, freq: Frequency, date: Date): number {
  const f = FREQUENCIES[freq]
  return f.kind === "days"
    ? Math.round((date.getTime() - start.getTime()) / DAY / f.step)
    : Math.round(monthsBetween(start, date) / f.step)
}

/** Première occurrence à la date donnée ou après. */
export function firstOnOrAfter(start: Date, freq: Frequency, date: Date): Date {
  if (date.getTime() <= start.getTime()) return start
  const f = FREQUENCIES[freq]
  let k =
    f.kind === "days"
      ? Math.ceil((date.getTime() - start.getTime()) / DAY / f.step)
      : Math.ceil(monthsBetween(start, date) / f.step)
  while (occurrenceAt(start, freq, k).getTime() < date.getTime()) k++
  while (k > 0 && occurrenceAt(start, freq, k - 1).getTime() >= date.getTime()) k--
  return occurrenceAt(start, freq, k)
}

/** Occurrences comprises entre `from` (une occurrence) et `until` inclus, bornées par `endDate`. */
export function occurrencesBetween(
  rule: { startDate: Date; frequency: Frequency; endDate: Date | null },
  from: Date,
  until: Date,
  limit = 500,
): Date[] {
  const out: Date[] = []
  let k = indexOf(rule.startDate, rule.frequency, from)
  for (; out.length < limit; k++) {
    const d = occurrenceAt(rule.startDate, rule.frequency, k)
    if (d.getTime() > until.getTime()) break
    if (rule.endDate && d.getTime() > rule.endDate.getTime()) break
    out.push(d)
  }
  return out
}

/** Occurrence qui suit `current` (une occurrence). */
export const nextAfter = (start: Date, freq: Frequency, current: Date) =>
  occurrenceAt(start, freq, indexOf(start, freq, current) + 1)

export const addDays = (d: Date, n: number) => new Date(d.getTime() + n * DAY)
