import { describe, expect, it } from "vitest"
import {
  addDays,
  firstOnOrAfter,
  indexOf,
  nextAfter,
  occurrenceAt,
  occurrencesBetween,
} from "./schedule"

const d = (s: string) => new Date(`${s}T00:00:00Z`)
const iso = (x: Date) => x.toISOString().slice(0, 10)

describe("occurrenceAt", () => {
  it("avance en jours pour les fréquences courtes", () => {
    expect(iso(occurrenceAt(d("2026-01-01"), "DAILY", 3))).toBe("2026-01-04")
    expect(iso(occurrenceAt(d("2026-01-01"), "WEEKLY", 2))).toBe("2026-01-15")
    expect(iso(occurrenceAt(d("2026-01-01"), "BIWEEKLY", 1))).toBe("2026-01-15")
  })

  it("avance en mois pour les fréquences longues", () => {
    expect(iso(occurrenceAt(d("2026-01-10"), "MONTHLY", 1))).toBe("2026-02-10")
    expect(iso(occurrenceAt(d("2026-01-10"), "QUARTERLY", 1))).toBe("2026-04-10")
    expect(iso(occurrenceAt(d("2026-01-10"), "YEARLY", 2))).toBe("2028-01-10")
  })

  it("garde le jour de départ : le 31 retombe le 31 après février", () => {
    const start = d("2026-01-31")
    expect(iso(occurrenceAt(start, "MONTHLY", 1))).toBe("2026-02-28")
    expect(iso(occurrenceAt(start, "MONTHLY", 2))).toBe("2026-03-31")
  })
})

describe("indexOf et nextAfter", () => {
  it("retrouve le numéro d'une occurrence", () => {
    expect(indexOf(d("2026-01-31"), "MONTHLY", d("2026-03-31"))).toBe(2)
    expect(indexOf(d("2026-01-01"), "WEEKLY", d("2026-01-22"))).toBe(3)
  })

  it("donne l'occurrence suivante", () => {
    expect(iso(nextAfter(d("2026-01-31"), "MONTHLY", d("2026-02-28")))).toBe("2026-03-31")
    expect(iso(nextAfter(d("2026-01-01"), "DAILY", d("2026-01-01")))).toBe("2026-01-02")
  })
})

describe("firstOnOrAfter", () => {
  it("renvoie le début si la date le précède", () => {
    expect(iso(firstOnOrAfter(d("2026-03-01"), "MONTHLY", d("2026-01-01")))).toBe("2026-03-01")
  })

  it("renvoie la date elle-même quand c'est une occurrence", () => {
    expect(iso(firstOnOrAfter(d("2026-01-15"), "MONTHLY", d("2026-04-15")))).toBe("2026-04-15")
  })

  it("renvoie l'occurrence suivante sinon", () => {
    expect(iso(firstOnOrAfter(d("2026-01-15"), "MONTHLY", d("2026-04-16")))).toBe("2026-05-15")
    expect(iso(firstOnOrAfter(d("2026-01-01"), "WEEKLY", d("2026-01-09")))).toBe("2026-01-15")
  })
})

describe("occurrencesBetween", () => {
  const rule = { startDate: d("2026-01-31"), frequency: "MONTHLY" as const, endDate: null }

  it("liste les occurrences, bornes comprises", () => {
    const list = occurrencesBetween(rule, d("2026-01-31"), d("2026-04-30")).map(iso)
    expect(list).toEqual(["2026-01-31", "2026-02-28", "2026-03-31", "2026-04-30"])
  })

  it("s'arrête à la date de fin de la règle", () => {
    const list = occurrencesBetween(
      { ...rule, endDate: d("2026-03-15") },
      d("2026-01-31"),
      d("2026-12-31"),
    )
    expect(list.map(iso)).toEqual(["2026-01-31", "2026-02-28"])
  })

  it("respecte la limite demandée", () => {
    const daily = { startDate: d("2026-01-01"), frequency: "DAILY" as const, endDate: null }
    expect(occurrencesBetween(daily, d("2026-01-01"), d("2030-01-01"), 10)).toHaveLength(10)
  })

  it("ne renvoie rien si la période est avant la prochaine occurrence", () => {
    expect(occurrencesBetween(rule, d("2026-02-28"), d("2026-02-27"))).toEqual([])
  })
})

describe("addDays", () => {
  it("ajoute des jours calendaires", () => {
    expect(iso(addDays(d("2026-02-27"), 3))).toBe("2026-03-02")
  })
})
