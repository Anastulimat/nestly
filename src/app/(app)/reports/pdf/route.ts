import { getReport } from "@/features/reports/queries"
import { resolveReportRequest } from "@/features/reports/request"
import { formatMoney } from "@/lib/money"
import { ReportPdf } from "@/lib/pdf"
import { requireMembership } from "@/server/auth"

const pct = (n: number) => `${Math.round(n * 100)} %`
const date = (d: Date) => d.toLocaleDateString("fr-FR", { timeZone: "UTC" })

/** Rapport d'une période en PDF (mêmes paramètres que la page : period, month / year, member). */
export async function GET(request: Request) {
  const { user, household, householdId } = await requireMembership()
  const { period, member } = await resolveReportRequest(
    householdId,
    Object.fromEntries(new URL(request.url).searchParams),
  )
  const cur = household.currency
  const report = await getReport(householdId, user.id, period, member?.id)
  const m = (n: number) => formatMoney(n, cur)
  const { totals: t, previous: p } = report

  const pdf = await ReportPdf.create(
    `Nestly — ${household.name} — généré le ${new Date().toLocaleDateString("fr-FR")}`,
  )
  pdf.title(`Rapport ${period.kind === "year" ? "annuel" : "mensuel"} — ${period.label}`)
  pdf.muted(`Foyer « ${household.name} » · ${member ? `Membre : ${member.name}` : "Tout le foyer"}`)
  pdf.muted(
    "Seuls les comptes visibles par l'utilisateur ayant généré ce rapport sont pris en compte ; les virements sont exclus.",
  )

  pdf.heading("Synthèse")
  pdf.keyValues([
    ["Revenus", m(t.income)],
    ["Dépenses", m(t.expense)],
    ["Épargne nette", m(t.net)],
    ["Taux d'épargne", t.savingsRate === null ? "—" : pct(t.savingsRate)],
    [`Période précédente : revenus / dépenses`, `${m(p.income)} / ${m(p.expense)}`],
  ])

  pdf.heading("Dépenses par catégorie")
  if (report.categories.length === 0) pdf.muted("Aucune dépense sur cette période.")
  else
    pdf.table(
      [
        { header: "Catégorie", width: 3 },
        { header: "Montant", width: 2, align: "right" },
        { header: "Part", width: 1, align: "right" },
        { header: "Période préc.", width: 2, align: "right" },
      ],
      [
        ...report.categories.map((c) => [c.name, m(c.total), pct(c.share), m(c.previous)]),
        ["Total", m(report.expenseTotal), "100 %", m(p.expense)],
      ],
    )

  if (period.kind === "year") {
    pdf.heading("Détail mensuel")
    pdf.table(
      [
        { header: "Mois", width: 2 },
        { header: "Revenus", width: 2, align: "right" },
        { header: "Dépenses", width: 2, align: "right" },
        { header: "Net", width: 2, align: "right" },
      ],
      report.months.map((x) => [
        x.month.toLocaleDateString("fr-FR", { month: "long", timeZone: "UTC" }),
        m(x.income),
        m(x.expense),
        m(x.income - x.expense),
      ]),
    )
  }

  if (report.topExpenses.length > 0) {
    pdf.heading("Plus grosses dépenses")
    pdf.table(
      [
        { header: "Date", width: 2 },
        { header: "Description", width: 4 },
        { header: "Catégorie", width: 3 },
        { header: "Montant", width: 2, align: "right" },
      ],
      report.topExpenses.map((e) => [
        date(e.date),
        e.description,
        e.category ?? "Sans catégorie",
        m(e.amount),
      ]),
    )
  }

  const bytes = await pdf.finish()
  return new Response(Buffer.from(bytes), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="nestly-rapport-${period.key}.pdf"`,
      "Cache-Control": "no-store",
    },
  })
}
