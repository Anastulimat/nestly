import { describe, expect, it } from "vitest"
import { safeNext } from "./action"
import { formatMoney, moneyInput } from "./money"
import { canAdmin, canWrite, hasRole } from "./permissions"

describe("safeNext", () => {
  it("accepte les chemins internes", () => {
    expect(safeNext("/transactions?page=2")).toBe("/transactions?page=2")
  })

  it.each([
    "//evil.com",
    "/\\evil.com",
    "https://evil.com",
    "javascript:alert(1)",
    "",
    null,
    undefined,
    3,
  ])("refuse %j", (value) => {
    expect(safeNext(value)).toBe("/dashboard")
  })

  it("utilise le repli demandé", () => {
    expect(safeNext("//x", "/login")).toBe("/login")
  })
})

describe("moneyInput", () => {
  const parse = (v: string, opts?: Parameters<typeof moneyInput>[0]) =>
    moneyInput(opts).safeParse(v)

  it("normalise virgule, espaces et décimales", () => {
    expect(parse("12,50").data).toBe("12.50")
    expect(parse("1 200.5").data).toBe("1200.5")
    expect(parse("  7 ").data).toBe("7")
  })

  it("refuse plus de 2 décimales, le texte et les montants énormes", () => {
    expect(parse("1,234").success).toBe(false)
    expect(parse("abc").success).toBe(false)
    expect(parse("1234567890123").success).toBe(false)
  })

  it("refuse zéro et les négatifs par défaut", () => {
    expect(parse("0").success).toBe(false)
    expect(parse("-5").success).toBe(false)
  })

  it("accepte zéro et les négatifs sur demande", () => {
    expect(parse("0", { allowZero: true }).success).toBe(true)
    expect(parse("-5", { allowNegative: true }).data).toBe("-5")
  })
})

describe("formatMoney", () => {
  it("formate en euros à la française", () => {
    expect(formatMoney(1234.5).replace(/\s/g, " ")).toBe("1 234,50 €")
  })

  it("accepte chaînes et objets décimaux", () => {
    expect(formatMoney("12").replace(/\s/g, " ")).toBe("12,00 €")
    expect(formatMoney({ toNumber: () => 3 }).replace(/\s/g, " ")).toBe("3,00 €")
  })
})

describe("permissions", () => {
  it("hiérarchise enfant < membre < administrateur", () => {
    expect(hasRole("ADMIN", "MEMBER")).toBe(true)
    expect(hasRole("CHILD", "MEMBER")).toBe(false)
    expect(canWrite("CHILD")).toBe(false)
    expect(canWrite("MEMBER")).toBe(true)
    expect(canAdmin("MEMBER")).toBe(false)
    expect(canAdmin("ADMIN")).toBe(true)
  })
})
