/** Périodes des rapports (mois ou année) ; dates en UTC « à minuit », fin exclusive. */
import {
  addMonths,
  monthKey,
  monthLabel,
  monthStart,
  parseMonthKey,
} from "@/features/budgets/month"

export type Period = {
  kind: "month" | "year"
  /** « 2026-12 » ou « 2026 » */
  key: string
  label: string
  from: Date
  /** exclusive */
  to: Date
  prevFrom: Date
  prevTo: Date
  /** 12 mois affichés dans les graphiques (le mois de la période et les 11 précédents, ou l'année civile) */
  chartMonths: Date[]
  prevKey: string
  nextKey: string
}

const parseYear = (v: unknown) => {
  if (typeof v !== "string" || !/^\d{4}$/.test(v)) return null
  const y = Number(v)
  return y >= 2000 && y <= 2100 ? y : null
}

export function resolvePeriod(
  raw: { period?: unknown; month?: unknown; year?: unknown },
  now = new Date(),
): Period {
  if (raw.period === "year") {
    const year = parseYear(raw.year) ?? now.getUTCFullYear()
    const from = new Date(Date.UTC(year, 0, 1))
    return {
      kind: "year",
      key: String(year),
      label: String(year),
      from,
      to: new Date(Date.UTC(year + 1, 0, 1)),
      prevFrom: new Date(Date.UTC(year - 1, 0, 1)),
      prevTo: from,
      chartMonths: Array.from({ length: 12 }, (_, i) => new Date(Date.UTC(year, i, 1))),
      prevKey: String(year - 1),
      nextKey: String(year + 1),
    }
  }
  const from = parseMonthKey(raw.month) ?? monthStart(now)
  return {
    kind: "month",
    key: monthKey(from),
    label: monthLabel(from),
    from,
    to: addMonths(from, 1),
    prevFrom: addMonths(from, -1),
    prevTo: from,
    chartMonths: Array.from({ length: 12 }, (_, i) => addMonths(from, i - 11)),
    prevKey: monthKey(addMonths(from, -1)),
    nextKey: monthKey(addMonths(from, 1)),
  }
}

/** Libellé court d'un mois pour les axes : « déc. » (« déc. 26 » en début d'année). */
export function shortMonth(d: Date, withYear = false) {
  const m = d.toLocaleDateString("fr-FR", { month: "short", timeZone: "UTC" }).replace(".", "")
  return withYear ? `${m} ${String(d.getUTCFullYear()).slice(2)}` : m
}
