import { describe, expect, it } from "vitest"
import {
  addMonthsClamped,
  buildSchedule,
  computeMonthlyPayment,
  firstMonthInterest,
  splitPayments,
} from "./amortization"

const d = (s: string) => new Date(`${s}T00:00:00Z`)
const iso = (x: Date) => x.toISOString().slice(0, 10)

describe("computeMonthlyPayment", () => {
  it("applique la formule classique d'amortissement", () => {
    expect(computeMonthlyPayment(10_000, 5, 12)).toBe(856.07)
    expect(computeMonthlyPayment(200_000, 3, 240)).toBe(1109.2)
  })

  it("divise simplement le capital quand le taux est nul", () => {
    expect(computeMonthlyPayment(1200, 0, 12)).toBe(100)
    expect(computeMonthlyPayment(1000, 0, 3)).toBe(333.33)
  })
})

describe("firstMonthInterest", () => {
  it("calcule les intérêts du premier mois", () => {
    expect(firstMonthInterest(10_000, 6)).toBe(50)
    expect(firstMonthInterest(10_000, 0)).toBe(0)
  })
})

describe("addMonthsClamped", () => {
  it("garde le jour quand il existe", () => {
    expect(iso(addMonthsClamped(d("2026-01-15"), 1))).toBe("2026-02-15")
  })

  it("ramène le jour à la fin du mois si besoin", () => {
    expect(iso(addMonthsClamped(d("2026-01-31"), 1))).toBe("2026-02-28")
    expect(iso(addMonthsClamped(d("2028-01-31"), 1))).toBe("2028-02-29")
  })

  it("passe l'année et accepte un décalage négatif", () => {
    expect(iso(addMonthsClamped(d("2026-11-30"), 3))).toBe("2027-02-28")
    expect(iso(addMonthsClamped(d("2026-03-31"), -1))).toBe("2026-02-28")
  })
})

describe("buildSchedule", () => {
  const input = {
    principal: 10_000,
    annualRatePct: 5,
    termMonths: 12,
    monthlyPayment: computeMonthlyPayment(10_000, 5, 12),
    startDate: d("2026-01-31"),
  }

  it("rembourse tout le capital à la dernière échéance", () => {
    const rows = buildSchedule(input)
    expect(rows).toHaveLength(12)
    expect(rows.at(-1)!.balance).toBe(0)
    expect(rows.at(-1)!.cumulativePrincipal).toBe(10_000)
  })

  it("répartit chaque mensualité en intérêts et capital", () => {
    const rows = buildSchedule(input)
    expect(rows[0].interest).toBe(41.67)
    for (const r of rows) expect(r.payment).toBeCloseTo(r.interest + r.principal, 2)
  })

  it("fait baisser les intérêts et monter le capital remboursé", () => {
    const rows = buildSchedule(input)
    for (let i = 1; i < rows.length; i++) {
      expect(rows[i].interest).toBeLessThanOrEqual(rows[i - 1].interest)
      expect(rows[i].principal).toBeGreaterThanOrEqual(rows[i - 1].principal - 0.01)
    }
  })

  it("numérote les échéances et gère les fins de mois", () => {
    const rows = buildSchedule(input)
    expect(rows[0].n).toBe(1)
    expect(iso(rows[0].date)).toBe("2026-02-28")
    expect(iso(rows[1].date)).toBe("2026-03-31")
  })

  it("renvoie un échéancier vide si la mensualité ne couvre pas les intérêts", () => {
    expect(buildSchedule({ ...input, monthlyPayment: 40 })).toEqual([])
  })
})

describe("splitPayments", () => {
  it("sépare intérêts et capital en suivant le capital restant", () => {
    const [a, b] = splitPayments(10_000, 6, [{ amount: 500 }, { amount: 500 }])
    expect(a).toEqual({ interestPart: 50, principalPart: 450, balance: 9550 })
    expect(b.interestPart).toBe(47.75)
    expect(b.principalPart).toBe(452.25)
    expect(b.balance).toBe(9097.75)
  })

  it("ne rembourse jamais plus que le capital restant", () => {
    const [p] = splitPayments(100, 0, [{ amount: 250 }])
    expect(p.principalPart).toBe(100)
    expect(p.balance).toBe(0)
  })
})
