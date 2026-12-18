/**
 * CSV : génération (export) et analyse (import) — fonctions pures, utilisables côté serveur et client.
 * Pensé pour les fichiers bancaires français : séparateur « ; », virgule décimale, dates JJ/MM/AAAA.
 */

// ---------- génération ----------

/**
 * Cellule texte sécurisée. Un tableur interprète comme formule toute cellule commençant par
 * = + - @ (ou tabulation / retour chariot) : on la neutralise avec une apostrophe (injection CSV).
 * Les nombres, eux, sont passés par `csvNumber` (le « - » d'un montant négatif est légitime).
 */
export function csvText(value: string, delimiter = ";") {
  const safe = /^[=+\-@\t\r]/.test(value) ? `'${value}` : value
  return quote(safe, delimiter)
}

/** Montant à la française : « -1234,50 » (sans séparateur de milliers). */
export const csvNumber = (n: number) => n.toFixed(2).replace(".", ",")

function quote(v: string, delimiter: string) {
  return v.includes(delimiter) || /["\n\r]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v
}

/** Lignes de cellules déjà sécurisées → fichier UTF-8 avec BOM (pour qu'Excel lise les accents). */
export const toCsv = (rows: string[][], delimiter = ";") =>
  "\uFEFF" + rows.map((r) => r.join(delimiter)).join("\r\n") + "\r\n"

// ---------- analyse ----------

/** Devine le séparateur d'après la première ligne (hors guillemets). */
export function detectDelimiter(text: string): string {
  const first = text.replace(/^\uFEFF/, "").split(/\r?\n/, 1)[0] ?? ""
  let inQuotes = false
  const count: Record<string, number> = { ";": 0, ",": 0, "\t": 0 }
  for (const ch of first) {
    if (ch === '"') inQuotes = !inQuotes
    else if (!inQuotes && ch in count) count[ch]++
  }
  const [best, n] = Object.entries(count).sort((a, b) => b[1] - a[1])[0]
  return n > 0 ? best : ";"
}

/** Analyse RFC 4180 (guillemets, guillemets doublés, retours à la ligne dans une cellule). */
export function parseCsv(text: string, delimiter = detectDelimiter(text)): string[][] {
  const rows: string[][] = []
  let row: string[] = []
  let cell = ""
  let inQuotes = false
  const src = text.replace(/^\uFEFF/, "")

  const endCell = () => {
    row.push(cell)
    cell = ""
  }
  const endRow = () => {
    endCell()
    // ignore les lignes entièrement vides
    if (row.some((c) => c.trim() !== "")) rows.push(row)
    row = []
  }

  for (let i = 0; i < src.length; i++) {
    const ch = src[i]
    if (inQuotes) {
      if (ch === '"') {
        if (src[i + 1] === '"') {
          cell += '"'
          i++
        } else inQuotes = false
      } else cell += ch
    } else if (ch === '"' && cell === "") inQuotes = true
    else if (ch === delimiter) endCell()
    else if (ch === "\n") endRow()
    else if (ch === "\r") {
      if (src[i + 1] === "\n") i++
      endRow()
    } else cell += ch
  }
  if (cell !== "" || row.length > 0) endRow()
  return rows
}

/**
 * Montant tel qu'écrit dans un export bancaire : « 1 234,56 », « -12.50 », « 12,50 € »,
 * « (12,50) » ou « 12,50- » (négatifs), « 1.234,56 », « 1,234.56 ». `null` si illisible.
 */
export function parseAmount(raw: string): number | null {
  let s = raw.trim()
  if (!s) return null
  let negative = false
  if (/^\(.*\)$/.test(s)) {
    negative = true
    s = s.slice(1, -1)
  }
  if (/-\s*$/.test(s)) {
    negative = true
    s = s.replace(/-\s*$/, "")
  }
  s = s.replace(/[\s\u00a0\u202f]/g, "").replace(/[€$£]|eur|usd/gi, "")
  if (s.startsWith("-")) {
    negative = true
    s = s.slice(1)
  } else if (s.startsWith("+")) s = s.slice(1)
  if (!/^\d[\d.,]*$/.test(s)) return null

  const lastComma = s.lastIndexOf(",")
  const lastDot = s.lastIndexOf(".")
  let decimal: "," | "." | null = null
  if (lastComma >= 0 && lastDot >= 0) decimal = lastComma > lastDot ? "," : "."
  else if (lastComma >= 0 || lastDot >= 0) {
    const sep = lastComma >= 0 ? "," : "."
    const parts = s.split(sep)
    // un seul séparateur suivi d'exactement 3 chiffres (« 1,234 ») : milliers ; sinon : décimales
    const thousands =
      parts.length > 2 || (parts.length === 2 && parts[1].length === 3 && parts[0] !== "0")
    decimal = thousands ? null : sep
  }
  let normalized = s
  if (decimal) {
    const [int, frac = ""] = [
      s.slice(0, s.lastIndexOf(decimal)),
      s.slice(s.lastIndexOf(decimal) + 1),
    ]
    if (frac.length > 2 || /[.,]/.test(frac)) return null // plus de 2 décimales : pas un montant
    normalized = int.replace(/[.,]/g, "") + "." + frac
  } else normalized = s.replace(/[.,]/g, "")
  const n = Number(normalized)
  if (!Number.isFinite(n)) return null
  const rounded = Math.round(n * 100) / 100
  return negative ? -rounded : rounded
}

/**
 * Date → « AAAA-MM-JJ » (null si illisible ou inexistante). Formats : AAAA-MM-JJ, AAAA/MM/JJ,
 * JJ/MM/AAAA, JJ-MM-AAAA, JJ.MM.AAAA, JJ/MM/AA ; une heure éventuelle est ignorée.
 * En cas d'ambiguïté jour/mois, le jour vient en premier (usage français).
 */
export function parseDate(raw: string): string | null {
  const s = raw.trim().split(/[T\s]/)[0]
  let y: number, m: number, d: number
  let match = /^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/.exec(s)
  if (match) [y, m, d] = [Number(match[1]), Number(match[2]), Number(match[3])]
  else if ((match = /^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4}|\d{2})$/.exec(s))) {
    d = Number(match[1])
    m = Number(match[2])
    y = Number(match[3])
    if (match[3].length === 2) y += 2000
  } else return null
  const date = new Date(Date.UTC(y, m - 1, d))
  if (date.getUTCFullYear() !== y || date.getUTCMonth() !== m - 1 || date.getUTCDate() !== d)
    return null
  return date.toISOString().slice(0, 10)
}

/** Texte d'un fichier : UTF-8 si valide, sinon Windows-1252 (export bancaire classique). */
export function decodeCsvBytes(bytes: ArrayBuffer): string {
  try {
    return new TextDecoder("utf-8", { fatal: true }).decode(bytes)
  } catch {
    return new TextDecoder("windows-1252").decode(bytes)
  }
}
