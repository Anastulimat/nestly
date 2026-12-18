/** Mois = 1er jour du mois en UTC (colonne `@db.Date`). Clé d'URL / de formulaire : « YYYY-MM ». */

const MONTH_RE = /^(\d{4})-(0[1-9]|1[0-2])$/

export const monthStart = (d: Date) => new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), 1))

export const addMonths = (d: Date, n: number) =>
  new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n, 1))

export const monthKey = (d: Date) => d.toISOString().slice(0, 7)

/** Clé valide → date ; sinon `null`. */
export function parseMonthKey(v: unknown): Date | null {
  if (typeof v !== "string") return null
  const m = MONTH_RE.exec(v)
  if (!m) return null
  const year = Number(m[1])
  if (year < 2000 || year > 2100) return null
  return new Date(Date.UTC(year, Number(m[2]) - 1, 1))
}

/** Paramètre d'URL → mois (le mois courant si absent ou invalide). */
export const resolveMonth = (v: unknown) => parseMonthKey(v) ?? monthStart(new Date())

export const monthLabel = (d: Date) =>
  d.toLocaleDateString("fr-FR", { month: "long", year: "numeric", timeZone: "UTC" })
