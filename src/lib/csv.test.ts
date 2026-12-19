import { describe, expect, it } from "vitest"
import { csvNumber, csvText, detectDelimiter, parseAmount, parseCsv, parseDate, toCsv } from "./csv"

describe("parseAmount", () => {
  it.each([
    ["12,50", 12.5],
    ["12.50", 12.5],
    ["-12,50", -12.5],
    ["+12,50", 12.5],
    ["1 234,56", 1234.56],
    ["1\u00a0234,56", 1234.56],
    ["1.234,56", 1234.56],
    ["1,234.56", 1234.56],
    ["12,50 €", 12.5],
    ["€12.50", 12.5],
    ["(12,50)", -12.5],
    ["12,50-", -12.5],
    ["1.234", 1234],
    ["0,5", 0.5],
    ["1000", 1000],
  ])("lit %j comme %d", (raw, expected) => {
    expect(parseAmount(raw)).toBe(expected)
  })

  it.each(["", "   ", "abc", "1,2345", "--5", "12abc", "1-2"])("rejette %j", (raw) => {
    expect(parseAmount(raw)).toBeNull()
  })
})

describe("parseDate", () => {
  it.each([
    ["2026-03-05", "2026-03-05"],
    ["2026/03/05", "2026-03-05"],
    ["05/03/2026", "2026-03-05"],
    ["5-3-2026", "2026-03-05"],
    ["05.03.2026", "2026-03-05"],
    ["05/03/26", "2026-03-05"],
    ["2026-03-05T10:20:30Z", "2026-03-05"],
    ["05/03/2026 14:00", "2026-03-05"],
  ])("lit %j comme %s", (raw, expected) => {
    expect(parseDate(raw)).toBe(expected)
  })

  it.each(["", "n'importe quoi", "31/02/2026", "2026-13-01", "32/01/2026", "2026-02-30"])(
    "rejette %j",
    (raw) => {
      expect(parseDate(raw)).toBeNull()
    },
  )

  it("accepte le 29 février d'une année bissextile seulement", () => {
    expect(parseDate("29/02/2028")).toBe("2028-02-29")
    expect(parseDate("29/02/2026")).toBeNull()
  })
})

describe("detectDelimiter", () => {
  it("détecte point-virgule, virgule et tabulation", () => {
    expect(detectDelimiter("a;b;c\n1;2;3")).toBe(";")
    expect(detectDelimiter("a,b,c\n1,2,3")).toBe(",")
    expect(detectDelimiter("a\tb\tc")).toBe("\t")
  })

  it("ignore les séparateurs entre guillemets et la marque BOM", () => {
    expect(detectDelimiter('"a;b;c",d')).toBe(",")
    expect(detectDelimiter("\uFEFFa;b")).toBe(";")
  })

  it("retombe sur le point-virgule sans séparateur", () => {
    expect(detectDelimiter("abc")).toBe(";")
  })
})

describe("parseCsv", () => {
  it("analyse des lignes simples", () => {
    expect(parseCsv("a;b\n1;2\n")).toEqual([
      ["a", "b"],
      ["1", "2"],
    ])
  })

  it("gère les guillemets, les guillemets doublés et les retours à la ligne dans une cellule", () => {
    const text = 'a;b\n"x;y";"il dit ""oui"""\n"ligne 1\nligne 2";z'
    expect(parseCsv(text)).toEqual([
      ["a", "b"],
      ["x;y", 'il dit "oui"'],
      ["ligne 1\nligne 2", "z"],
    ])
  })

  it("accepte les fins de ligne Windows et ignore les lignes vides", () => {
    expect(parseCsv("a;b\r\n\r\n1;2\r\n")).toEqual([
      ["a", "b"],
      ["1", "2"],
    ])
  })

  it("garde les cellules vides", () => {
    expect(parseCsv("a;;c")).toEqual([["a", "", "c"]])
  })

  it("retire la marque BOM", () => {
    expect(parseCsv("\uFEFFa;b")[0][0]).toBe("a")
  })
})

describe("génération", () => {
  it("met entre guillemets les cellules qui en ont besoin", () => {
    expect(csvText("simple")).toBe("simple")
    expect(csvText("a;b")).toBe('"a;b"')
    expect(csvText('dit "oui"')).toBe('"dit ""oui"""')
  })

  it("protège les textes qui ressemblent à une formule", () => {
    for (const bad of ["=SOMME(A1)", "+1", "-1", "@x"])
      expect(csvText(bad).startsWith("'")).toBe(true)
  })

  it("écrit les nombres avec une virgule décimale", () => {
    expect(csvNumber(12.5)).toBe("12,50")
  })

  it("fait l'aller-retour avec l'analyse", () => {
    const rows = [
      ["date", "libellé", "montant"],
      ["2026-03-05", 'café "du coin"; ok', "12,50"],
    ]
    // toCsv attend des cellules déjà protégées : chaque texte passe par csvText
    expect(parseCsv(toCsv(rows.map((r) => r.map((c) => csvText(c)))))).toEqual(rows)
  })
})
