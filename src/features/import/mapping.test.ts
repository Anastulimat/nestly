import { describe, expect, it } from "vitest"
import { buildRows, guessMapping, MAX_ROWS, type Mapping } from "./mapping"

const base: Mapping = {
  hasHeader: true,
  date: 0,
  description: 1,
  mode: "single",
  amount: 2,
  debit: 0,
  credit: 0,
  category: -1,
  invert: false,
}

describe("guessMapping", () => {
  it("reconnaît un relevé français avec une colonne montant", () => {
    const m = guessMapping(["Date opération", "Libellé", "Montant", "Catégorie"])
    expect(m).toMatchObject({ date: 0, description: 1, amount: 2, category: 3, mode: "single" })
  })

  it("préfère la date d'opération à la date de valeur", () => {
    const m = guessMapping(["Date de valeur", "Date opération", "Libellé", "Montant"])
    expect(m.date).toBe(1)
  })

  it("reconnaît des colonnes débit et crédit séparées", () => {
    const m = guessMapping(["Date", "Libellé", "Débit", "Crédit"])
    expect(m).toMatchObject({ mode: "split", debit: 2, credit: 3 })
  })

  it("reconnaît un relevé en anglais", () => {
    const m = guessMapping(["Date", "Description", "Amount"])
    expect(m).toMatchObject({ date: 0, description: 1, amount: 2, category: -1 })
  })
})

describe("buildRows", () => {
  it("convertit les lignes valides", () => {
    const { rows, errors } = buildRows(
      [
        ["Date", "Libellé", "Montant"],
        ["05/03/2026", "  Carrefour   Market ", "-12,50"],
        ["06/03/2026", "Salaire", "1 500,00"],
      ],
      base,
    )
    expect(errors).toEqual([])
    expect(rows).toEqual([
      {
        line: 2,
        date: "2026-03-05",
        description: "Carrefour Market",
        amount: -12.5,
        category: null,
      },
      { line: 3, date: "2026-03-06", description: "Salaire", amount: 1500, category: null },
    ])
  })

  it("signale les dates et montants illisibles avec le bon numéro de ligne", () => {
    const { rows, errors } = buildRows(
      [
        ["Date", "Libellé", "Montant"],
        ["pas une date", "A", "1"],
        ["05/03/2026", "B", "abc"],
        ["05/03/2026", "C", "0"],
        ["05/03/2026", "D", "5"],
      ],
      base,
    )
    expect(rows.map((r) => r.description)).toEqual(["D"])
    expect(errors.map((e) => e.line)).toEqual([2, 3, 4])
    expect(errors[2].message).toBe("Montant nul")
  })

  it("lit le débit en négatif et le crédit en positif", () => {
    const m: Mapping = { ...base, mode: "split", debit: 2, credit: 3 }
    const { rows, errors } = buildRows(
      [
        ["Date", "Libellé", "Débit", "Crédit"],
        ["05/03/2026", "Achat", "20,00", ""],
        ["06/03/2026", "Remboursement", "", "15,00"],
        ["07/03/2026", "Débit déjà négatif", "-8,00", ""],
        ["08/03/2026", "Vide", "", ""],
      ],
      m,
    )
    expect(rows.map((r) => r.amount)).toEqual([-20, 15, -8])
    expect(errors).toEqual([{ line: 5, message: "Ni débit ni crédit" }])
  })

  it("inverse les signes pour les relevés de carte de crédit", () => {
    const { rows } = buildRows(
      [
        ["d", "l", "m"],
        ["05/03/2026", "Achat", "30"],
      ],
      { ...base, invert: true },
    )
    expect(rows[0].amount).toBe(-30)
  })

  it("traite la première ligne comme une donnée quand il n'y a pas d'en-tête", () => {
    const { rows } = buildRows([["05/03/2026", "Achat", "-3"]], { ...base, hasHeader: false })
    expect(rows).toHaveLength(1)
    expect(rows[0].line).toBe(1)
  })

  it("remplace une description vide et retire l'apostrophe de protection des formules", () => {
    const { rows } = buildRows(
      [
        ["d", "l", "m", "c"],
        ["05/03/2026", "'=SOMME(A1)", "-1", "'+Divers"],
        ["05/03/2026", "", "-2", ""],
      ],
      { ...base, category: 3 },
    )
    expect(rows[0].description).toBe("=SOMME(A1)")
    expect(rows[0].category).toBe("+Divers")
    expect(rows[1].description).toBe("(sans description)")
    expect(rows[1].category).toBeNull()
  })

  it("tronque la description à 120 caractères", () => {
    const { rows } = buildRows(
      [
        ["d", "l", "m"],
        ["05/03/2026", "x".repeat(300), "-1"],
      ],
      base,
    )
    expect(rows[0].description).toHaveLength(120)
  })

  it("limite le nombre de lignes importées", () => {
    const table = [
      ["d", "l", "m"],
      ...Array.from({ length: MAX_ROWS + 5 }, () => ["05/03/2026", "x", "-1"]),
    ]
    const out = buildRows(table, base)
    expect(out.rows).toHaveLength(MAX_ROWS)
    expect(out.tooMany).toBe(true)
  })
})
