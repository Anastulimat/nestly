import { describe, expect, it } from "vitest"
import { resolvePeriod, shortMonth } from "./period"

const d = (s: string) => new Date(`${s}T00:00:00Z`)
const now = d("2026-12-19")

describe("resolvePeriod", () => {
  it("prend le mois courant par défaut", () => {
    const p = resolvePeriod({}, now)
    expect(p.kind).toBe("month")
    expect(p.key).toBe("2026-12")
    expect(p.from.toISOString().slice(0, 10)).toBe("2026-12-01")
    expect(p.to.toISOString().slice(0, 10)).toBe("2027-01-01")
    expect(p.prevKey).toBe("2026-11")
    expect(p.nextKey).toBe("2027-01")
  })

  it("lit un mois demandé et calcule la période précédente", () => {
    const p = resolvePeriod({ month: "2026-03" }, now)
    expect(p.key).toBe("2026-03")
    expect(p.prevFrom.toISOString().slice(0, 10)).toBe("2026-02-01")
    expect(p.prevTo.toISOString().slice(0, 10)).toBe("2026-03-01")
  })

  it("affiche les 12 mois qui finissent par le mois choisi", () => {
    const p = resolvePeriod({ month: "2026-03" }, now)
    expect(p.chartMonths).toHaveLength(12)
    expect(p.chartMonths[0].toISOString().slice(0, 7)).toBe("2025-04")
    expect(p.chartMonths[11].toISOString().slice(0, 7)).toBe("2026-03")
  })

  it("ignore un mois invalide", () => {
    expect(resolvePeriod({ month: "2026-99" }, now).key).toBe("2026-12")
  })

  it("gère une année", () => {
    const p = resolvePeriod({ period: "year", year: "2025" }, now)
    expect(p.kind).toBe("year")
    expect(p.label).toBe("2025")
    expect(p.from.toISOString().slice(0, 10)).toBe("2025-01-01")
    expect(p.to.toISOString().slice(0, 10)).toBe("2026-01-01")
    expect(p.prevKey).toBe("2024")
    expect(p.nextKey).toBe("2026")
    expect(p.chartMonths).toHaveLength(12)
    expect(p.chartMonths[0].toISOString().slice(0, 7)).toBe("2025-01")
  })

  it("prend l'année courante si l'année demandée est invalide ou hors limites", () => {
    expect(resolvePeriod({ period: "year", year: "abc" }, now).key).toBe("2026")
    expect(resolvePeriod({ period: "year", year: "1800" }, now).key).toBe("2026")
  })
})

describe("shortMonth", () => {
  it("abrège le mois sans point", () => {
    expect(shortMonth(d("2026-12-01"))).toBe("déc")
  })

  it("ajoute l'année sur deux chiffres à la demande", () => {
    expect(shortMonth(d("2026-01-01"), true)).toBe("janv 26")
  })
})
