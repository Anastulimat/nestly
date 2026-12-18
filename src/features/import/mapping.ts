/** Conversion d'un fichier CSV bancaire en lignes de transactions (fonctions pures, côté client). */
import { parseAmount, parseDate } from "@/lib/csv"

export type Mapping = {
  hasHeader: boolean
  date: number
  description: number
  /** « single » : une colonne montant signée ; « split » : colonnes débit et crédit */
  mode: "single" | "split"
  amount: number
  debit: number
  credit: number
  /** -1 = pas de colonne catégorie */
  category: number
  /** inverse les signes (relevés de carte de crédit : les achats sont positifs) */
  invert: boolean
}

export type ParsedRow = {
  /** numéro de ligne dans le fichier (en-tête compris) */
  line: number
  date: string
  description: string
  /** négatif = dépense */
  amount: number
  category: string | null
}
export type RowError = { line: number; message: string }

export const MAX_ROWS = 3000

const plain = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .trim()

/** Devine les colonnes d'après les en-têtes (français et anglais). */
export function guessMapping(header: string[]): Mapping {
  const names = header.map(plain)
  const find = (re: RegExp) => names.findIndex((n) => re.test(n))
  const debit = find(/\bdebit|\bretrait|\bwithdrawal/)
  const credit = find(/\bcredit|\bdepot|\bdeposit/)
  const amount = find(/montant|amount|somme|^valeur$/)
  const description = find(
    /libelle|description|label|intitule|objet|detail|beneficiaire|memo|payee/,
  )
  const date = (() => {
    // préfère la date d'opération à la date de valeur
    const op = find(/date.*(operation|comptab|transaction)|(operation|transaction).*date/)
    return op >= 0 ? op : find(/\bdate/)
  })()
  const split = amount < 0 && debit >= 0 && credit >= 0
  return {
    hasHeader: true,
    date: Math.max(date, 0),
    description: description >= 0 ? description : Math.min(1, header.length - 1),
    mode: split ? "split" : "single",
    amount: amount >= 0 ? amount : Math.min(2, header.length - 1),
    debit: Math.max(debit, 0),
    credit: Math.max(credit, 0),
    category: find(/categor/),
    invert: false,
  }
}

const cell = (row: string[], i: number) => (i >= 0 ? (row[i] ?? "").trim() : "")

/** Les exports (les nôtres) préfixent d'une apostrophe les textes qui ressemblent à une formule. */
const unguard = (s: string) => (/^'[=+\-@]/.test(s) ? s.slice(1) : s)

export function buildRows(
  table: string[][],
  m: Mapping,
): { rows: ParsedRow[]; errors: RowError[]; tooMany: boolean } {
  const rows: ParsedRow[] = []
  const errors: RowError[] = []
  const start = m.hasHeader ? 1 : 0

  for (let i = start; i < table.length; i++) {
    const r = table[i]
    const line = i + 1
    const date = parseDate(cell(r, m.date))
    if (!date) {
      errors.push({ line, message: `Date illisible : « ${cell(r, m.date)} »` })
      continue
    }

    let amount: number | null
    if (m.mode === "single") {
      amount = parseAmount(cell(r, m.amount))
      if (amount === null) {
        errors.push({ line, message: `Montant illisible : « ${cell(r, m.amount)} »` })
        continue
      }
    } else {
      const d = parseAmount(cell(r, m.debit))
      const c = parseAmount(cell(r, m.credit))
      if (d === null && c === null) {
        errors.push({ line, message: "Ni débit ni crédit" })
        continue
      }
      // certaines banques écrivent le débit en négatif : on prend la valeur absolue
      amount = Math.abs(c ?? 0) - Math.abs(d ?? 0)
    }
    if (m.invert) amount = -amount
    amount = Math.round(amount * 100) / 100
    if (amount === 0) {
      errors.push({ line, message: "Montant nul" })
      continue
    }

    const description = unguard(cell(r, m.description)).replace(/\s+/g, " ").slice(0, 120)
    const category = unguard(cell(r, m.category)) || null
    rows.push({ line, date, description: description || "(sans description)", amount, category })
  }
  return { rows: rows.slice(0, MAX_ROWS), errors, tooMany: rows.length > MAX_ROWS }
}
