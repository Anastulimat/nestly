import { describe, expect, it } from "vitest"
import { matchRule, normalize, type Rule } from "./match"

const rule = (keyword: string, categoryId: string, type: Rule["type"] = "EXPENSE"): Rule => ({
  keyword,
  categoryId,
  type,
})

describe("normalize", () => {
  it("retire accents, casse et ponctuation", () => {
    expect(normalize("CARREFOUR-Market")).toBe("carrefour market")
    expect(normalize("  Café   de l'Été ")).toBe("cafe de l ete")
  })

  it("renvoie une chaîne vide pour un texte sans caractère utile", () => {
    expect(normalize("***")).toBe("")
  })
})

describe("matchRule", () => {
  const rules = [
    rule("carrefour", "courses"),
    rule("carrefour city", "proximite"),
    rule("eau", "eau"),
    rule("salaire", "salaire", "INCOME"),
  ]

  it("trouve la catégorie d'une description", () => {
    expect(matchRule("CB CARREFOUR MARKET 0452", "EXPENSE", rules)?.categoryId).toBe("courses")
  })

  it("préfère le mot-clé le plus long", () => {
    expect(matchRule("Carrefour City Paris", "EXPENSE", rules)?.categoryId).toBe("proximite")
  })

  it("ne correspond qu'à des mots entiers", () => {
    expect(matchRule("Bureau de poste", "EXPENSE", rules)).toBeNull()
    expect(matchRule("Facture eau juin", "EXPENSE", rules)?.categoryId).toBe("eau")
  })

  it("ignore accents et casse des deux côtés", () => {
    const r = [rule("cafe", "sorties")]
    expect(matchRule("Le CAFÉ du coin", "EXPENSE", r)?.categoryId).toBe("sorties")
  })

  it("respecte le type de la transaction", () => {
    expect(matchRule("Salaire décembre", "EXPENSE", rules)).toBeNull()
    expect(matchRule("Salaire décembre", "INCOME", rules)?.categoryId).toBe("salaire")
  })

  it("ignore les règles sans mot-clé et renvoie null sans correspondance", () => {
    expect(matchRule("Quelque chose", "EXPENSE", [rule("", "x")])).toBeNull()
    expect(matchRule("Quelque chose", "EXPENSE", rules)).toBeNull()
  })
})
