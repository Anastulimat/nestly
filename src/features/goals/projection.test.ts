import { describe, expect, it } from "vitest"
import { projectGoal } from "./projection"

const d = (s: string) => new Date(`${s}T00:00:00Z`)
const today = d("2026-07-01")

describe("projectGoal", () => {
  it("marque l'objectif atteint quand le cible est couverte", () => {
    const p = projectGoal({
      targetAmount: 1000,
      contributions: [{ amount: 1000, date: d("2026-01-01") }],
      targetDate: null,
      today,
    })
    expect(p.status).toBe("completed")
    expect(p.remaining).toBe(0)
    expect(p.ratio).toBe(1)
    expect(p.projectedDate).toBeNull()
  })

  it("plafonne la progression à 100 % en cas de dépassement", () => {
    const p = projectGoal({
      targetAmount: 500,
      contributions: [{ amount: 800, date: d("2026-01-01") }],
      targetDate: null,
      today,
    })
    expect(p.ratio).toBe(1)
    expect(p.remaining).toBe(0)
  })

  it("compte les retraits (montants négatifs) dans le total épargné", () => {
    const p = projectGoal({
      targetAmount: 1000,
      contributions: [
        { amount: 600, date: d("2026-01-01") },
        { amount: -100, date: d("2026-02-01") },
      ],
      targetDate: null,
      today,
    })
    expect(p.saved).toBe(500)
    expect(p.remaining).toBe(500)
    expect(p.ratio).toBe(0.5)
  })

  it("projette une date à partir du rythme moyen, sans échéance", () => {
    const p = projectGoal({
      targetAmount: 1200,
      contributions: [{ amount: 600, date: d("2026-01-01") }],
      targetDate: null,
      today,
    })
    expect(p.status).toBe("projected")
    expect(p.monthlyRate).toBeGreaterThan(0)
    expect(p.projectedDate!.getTime()).toBeGreaterThan(today.getTime())
    expect(p.requiredMonthly).toBeNull()
  })

  it("est dans les temps quand la projection tombe avant l'échéance", () => {
    const p = projectGoal({
      targetAmount: 1200,
      contributions: [{ amount: 900, date: d("2026-01-01") }],
      targetDate: d("2027-07-01"),
      today,
    })
    expect(p.status).toBe("on-track")
    expect(p.overdue).toBe(false)
  })

  it("est en retard quand la projection dépasse l'échéance", () => {
    const p = projectGoal({
      targetAmount: 10_000,
      contributions: [{ amount: 100, date: d("2026-01-01") }],
      targetDate: d("2026-12-31"),
      today,
    })
    expect(p.status).toBe("late")
    expect(p.requiredMonthly).toBeGreaterThan(p.monthlyRate!)
  })

  it("calcule le versement mensuel nécessaire jusqu'à l'échéance", () => {
    const p = projectGoal({
      targetAmount: 1200,
      contributions: [],
      targetDate: d("2027-07-01"),
      today,
    })
    // 1200 € sur ~12 mois
    expect(p.requiredMonthly).toBeGreaterThan(95)
    expect(p.requiredMonthly).toBeLessThan(105)
    expect(p.status).toBe("no-rate")
  })

  it("demande tout le reste quand l'échéance est passée", () => {
    const p = projectGoal({
      targetAmount: 1000,
      contributions: [{ amount: 200, date: d("2026-01-01") }],
      targetDate: d("2026-06-01"),
      today,
    })
    expect(p.overdue).toBe(true)
    expect(p.requiredMonthly).toBe(800)
  })

  it("n'extrapole pas un premier versement isolé à un rythme démesuré", () => {
    const p = projectGoal({
      targetAmount: 10_000,
      contributions: [{ amount: 500, date: today }],
      targetDate: null,
      today,
    })
    // au moins un mois écoulé : 500 € / mois, pas davantage
    expect(p.monthlyRate).toBe(500)
  })

  it("n'a pas de projection sans épargne", () => {
    const p = projectGoal({ targetAmount: 1000, contributions: [], targetDate: null, today })
    expect(p.monthlyRate).toBeNull()
    expect(p.projectedDate).toBeNull()
    expect(p.status).toBe("no-rate")
  })
})
