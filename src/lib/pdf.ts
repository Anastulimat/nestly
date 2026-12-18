import { PDFDocument, StandardFonts, rgb, type PDFFont, type PDFPage } from "pdf-lib"

/**
 * Petit moteur de rapport PDF (texte et tableaux) sur pdf-lib, avec les polices standard.
 * Ces polices n'encodent que le jeu WinAnsi : tout autre caractère (emoji, espace fine
 * insécable des montants…) est remplacé pour ne jamais faire échouer la génération.
 */

const PAGE = { w: 595.28, h: 841.89, margin: 48 }
const EXTRA = new Set("€’‘“”–—•…")

/** Texte sûr pour WinAnsi (Latin-1 + quelques signes). */
export function pdfSafe(text: string) {
  return [
    ...text
      .replace(/[\u202f\u00a0]/g, " ")
      .replace(/\u2212/g, "-")
      .replace(/[\r\n\t]+/g, " "),
  ]
    .map((ch) => {
      const code = ch.codePointAt(0)!
      return code >= 32 && (code <= 0xff || EXTRA.has(ch)) && !(code >= 0x7f && code <= 0x9f)
        ? ch
        : "?"
    })
    .join("")
}

export type Column = { header: string; width: number; align?: "left" | "right" }

export class ReportPdf {
  private constructor(
    private doc: PDFDocument,
    private font: PDFFont,
    private bold: PDFFont,
    private page: PDFPage,
    private y: number,
    private footer: string,
  ) {}

  static async create(footer: string) {
    const doc = await PDFDocument.create()
    const font = await doc.embedFont(StandardFonts.Helvetica)
    const bold = await doc.embedFont(StandardFonts.HelveticaBold)
    const page = doc.addPage([PAGE.w, PAGE.h])
    return new ReportPdf(doc, font, bold, page, PAGE.h - PAGE.margin, footer)
  }

  private newPage() {
    this.page = this.doc.addPage([PAGE.w, PAGE.h])
    this.y = PAGE.h - PAGE.margin
  }

  /** Réserve de la place, ou saute de page. */
  private ensure(height: number) {
    if (this.y - height < PAGE.margin + 20) this.newPage()
  }

  private fit(text: string, font: PDFFont, size: number, width: number) {
    let t = pdfSafe(text)
    if (font.widthOfTextAtSize(t, size) <= width) return t
    while (t.length > 1 && font.widthOfTextAtSize(t + "…", size) > width) t = t.slice(0, -1)
    return pdfSafe(t + "…")
  }

  title(text: string) {
    this.ensure(30)
    this.page.drawText(pdfSafe(text), { x: PAGE.margin, y: this.y - 18, size: 20, font: this.bold })
    this.y -= 30
  }

  muted(text: string) {
    this.ensure(16)
    this.page.drawText(this.fit(text, this.font, 9.5, PAGE.w - 2 * PAGE.margin), {
      x: PAGE.margin,
      y: this.y - 10,
      size: 9.5,
      font: this.font,
      color: rgb(0.4, 0.4, 0.4),
    })
    this.y -= 15
  }

  heading(text: string) {
    this.ensure(40)
    this.y -= 14
    this.page.drawText(pdfSafe(text), { x: PAGE.margin, y: this.y - 12, size: 13, font: this.bold })
    this.y -= 24
  }

  space(n = 8) {
    this.y -= n
  }

  /** Paires libellé / valeur sur deux colonnes. */
  keyValues(rows: [string, string][]) {
    for (const [k, v] of rows) {
      this.ensure(16)
      this.page.drawText(pdfSafe(k), {
        x: PAGE.margin,
        y: this.y - 11,
        size: 10.5,
        font: this.font,
      })
      const w = this.bold.widthOfTextAtSize(pdfSafe(v), 10.5)
      this.page.drawText(pdfSafe(v), {
        x: PAGE.w - PAGE.margin - w,
        y: this.y - 11,
        size: 10.5,
        font: this.bold,
      })
      this.y -= 16
    }
  }

  table(columns: Column[], rows: string[][]) {
    const size = 9.5
    const total = PAGE.w - 2 * PAGE.margin
    const sum = columns.reduce((s, c) => s + c.width, 0)
    const widths = columns.map((c) => (c.width / sum) * total)

    const drawRow = (cells: string[], font: PDFFont, header: boolean) => {
      this.ensure(18)
      if (header)
        this.page.drawRectangle({
          x: PAGE.margin,
          y: this.y - 16,
          width: total,
          height: 17,
          color: rgb(0.94, 0.95, 0.95),
        })
      let x = PAGE.margin
      cells.forEach((cell, i) => {
        const text = this.fit(cell, font, size, widths[i] - 10)
        const w = font.widthOfTextAtSize(text, size)
        this.page.drawText(text, {
          x: columns[i].align === "right" ? x + widths[i] - 5 - w : x + 5,
          y: this.y - 12,
          size,
          font,
        })
        x += widths[i]
      })
      this.y -= 17
    }
    const headers = columns.map((c) => c.header)

    drawRow(headers, this.bold, true)
    for (const r of rows) {
      // saut de page au milieu du tableau : on répète l'en-tête
      if (this.y - 18 < PAGE.margin + 20) {
        this.newPage()
        drawRow(headers, this.bold, true)
      }
      drawRow(r, this.font, false)
    }
    this.y -= 4
  }

  /** Pied de page numéroté sur toutes les pages, puis octets du PDF. */
  async finish() {
    const pages = this.doc.getPages()
    pages.forEach((p, i) => {
      p.drawText(this.fit(this.footer, this.font, 8, PAGE.w - 2 * PAGE.margin - 60), {
        x: PAGE.margin,
        y: 28,
        size: 8,
        font: this.font,
        color: rgb(0.5, 0.5, 0.5),
      })
      const label = `${i + 1} / ${pages.length}`
      p.drawText(label, {
        x: PAGE.w - PAGE.margin - this.font.widthOfTextAtSize(label, 8),
        y: 28,
        size: 8,
        font: this.font,
        color: rgb(0.5, 0.5, 0.5),
      })
    })
    return this.doc.save()
  }
}
