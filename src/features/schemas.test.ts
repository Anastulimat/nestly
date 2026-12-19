import { describe, expect, it } from "vitest"
import { changePasswordSchema, loginSchema, passwordSchema, registerSchema } from "./auth/schemas"
import { filtersSchema, transactionSchema } from "./transactions/schemas"

describe("passwordSchema", () => {
  it("exige 10 caractères avec majuscule, minuscule et chiffre", () => {
    expect(passwordSchema.safeParse("Abcdefghi1").success).toBe(true)
    expect(passwordSchema.safeParse("Abcdefgh1").success).toBe(false) // trop court
    expect(passwordSchema.safeParse("abcdefghi1").success).toBe(false) // pas de majuscule
    expect(passwordSchema.safeParse("ABCDEFGHI1").success).toBe(false) // pas de minuscule
    expect(passwordSchema.safeParse("Abcdefghij").success).toBe(false) // pas de chiffre
    expect(passwordSchema.safeParse("A1" + "a".repeat(200)).success).toBe(false) // trop long
  })
})

describe("auth", () => {
  it("normalise l'e-mail (espaces, casse) à la connexion et à l'inscription", () => {
    expect(loginSchema.parse({ email: "  Alex@Example.COM ", password: "x" }).email).toBe(
      "alex@example.com",
    )
    const r = registerSchema.parse({ name: " Alex ", email: "A@b.fr", password: "Abcdefghi1" })
    expect(r.name).toBe("Alex")
    expect(r.email).toBe("a@b.fr")
  })

  it("refuse un e-mail invalide et un nom trop court", () => {
    expect(loginSchema.safeParse({ email: "pas-un-mail", password: "x" }).success).toBe(false)
    expect(
      registerSchema.safeParse({ name: "A", email: "a@b.fr", password: "Abcdefghi1" }).success,
    ).toBe(false)
  })

  it("applique les règles de mot de passe au changement", () => {
    expect(
      changePasswordSchema.safeParse({ currentPassword: "x", newPassword: "faible" }).success,
    ).toBe(false)
    expect(
      changePasswordSchema.safeParse({ currentPassword: "x", newPassword: "Abcdefghi1" }).success,
    ).toBe(true)
  })
})

describe("transactionSchema", () => {
  const valid = {
    type: "EXPENSE",
    amount: "12,50",
    date: "2026-03-05",
    description: "  Courses ",
    accountId: "acc1",
  }

  it("accepte une transaction valide et nettoie les champs", () => {
    const t = transactionSchema.parse({ ...valid, categoryId: "", note: "", tags: "" })
    expect(t.amount).toBe("12.50")
    expect(t.description).toBe("Courses")
    expect(t.categoryId).toBeUndefined()
    expect(t.note).toBeUndefined()
    expect(t.tags).toEqual([])
  })

  it("dédoublonne et normalise les étiquettes", () => {
    const t = transactionSchema.parse({ ...valid, tags: "#Vacances, vacances ; Été" })
    expect(t.tags).toEqual(["vacances", "été"])
  })

  it("refuse les étiquettes trop nombreuses ou trop longues", () => {
    const many = Array.from({ length: 11 }, (_, i) => `t${i}`).join(",")
    expect(transactionSchema.safeParse({ ...valid, tags: many }).success).toBe(false)
    expect(transactionSchema.safeParse({ ...valid, tags: "x".repeat(31) }).success).toBe(false)
  })

  it("refuse un virement (non éditable ici), une date invalide et une description vide", () => {
    expect(transactionSchema.safeParse({ ...valid, type: "TRANSFER" }).success).toBe(false)
    expect(transactionSchema.safeParse({ ...valid, date: "05/03/2026" }).success).toBe(false)
    expect(transactionSchema.safeParse({ ...valid, description: "   " }).success).toBe(false)
  })
})

describe("filtersSchema", () => {
  it("applique les valeurs par défaut", () => {
    expect(filtersSchema.parse({})).toMatchObject({ sort: "date", dir: "desc", page: 1 })
  })

  it("convertit la page et normalise l'étiquette", () => {
    const f = filtersSchema.parse({ page: "3", tag: " Vacances " })
    expect(f.page).toBe(3)
    expect(f.tag).toBe("vacances")
  })

  it("refuse les valeurs hors limites", () => {
    expect(filtersSchema.safeParse({ page: "0" }).success).toBe(false)
    expect(filtersSchema.safeParse({ sort: "description" }).success).toBe(false)
    expect(filtersSchema.safeParse({ type: "AUTRE" }).success).toBe(false)
  })
})
