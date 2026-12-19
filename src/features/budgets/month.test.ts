import { describe, expect, it } from "vitest"
import { addMonths, monthKey, monthLabel, monthStart, parseMonthKey, resolveMonth } from "./month"

const d = (s: string) => new Date(`${s}T00:00:00Z`)

describe("month", () => {
  it("ramène une date au premier jour du mois (UTC)", () => {
    expect(monthStart(new Date("2026-03-17T23:59:59Z")).toISOString()).toBe(
      "2026-03-01T00:00:00.000Z",
    )
  })

  it("ajoute des mois, y compris à cheval sur les années", () => {
    expect(monthKey(addMonths(d("2026-11-01"), 3))).toBe("2027-02")
    expect(monthKey(addMonths(d("2026-01-01"), -1))).toBe("2025-12")
    expect(monthKey(addMonths(d("2026-01-01"), -13))).toBe("2024-12")
  })

  it("formate la clé d'un mois", () => {
    expect(monthKey(d("2026-03-01"))).toBe("2026-03")
  })

  it("lit les clés valides et rejette les autres", () => {
    expect(parseMonthKey("2026-03")?.toISOString()).toBe("2026-03-01T00:00:00.000Z")
    for (const bad of [
      "2026-13",
      "2026-00",
      "1999-12",
      "2101-01",
      "2026-3",
      "abc",
      "",
      null,
      42,
      undefined,
    ])
      expect(parseMonthKey(bad)).toBeNull()
  })

  it("utilise le mois courant quand le paramètre est invalide", () => {
    expect(resolveMonth("n'importe quoi").getTime()).toBe(monthStart(new Date()).getTime())
    expect(monthKey(resolveMonth("2025-07"))).toBe("2025-07")
  })

  it("écrit le mois en français", () => {
    expect(monthLabel(d("2026-03-01"))).toBe("mars 2026")
  })
})
