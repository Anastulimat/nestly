import { buildWhere, parseFilters } from "@/features/transactions/queries"
import { csvNumber, csvText, toCsv } from "@/lib/csv"
import { accountNameSelect, maskAccountName } from "@/features/accounts/queries"
import { db } from "@/lib/db"
import { requireMembership } from "@/server/auth"

/** Garde-fou : un export ne dépasse pas cette taille. */
const MAX_ROWS = 50_000

const TYPE_LABEL = { EXPENSE: "Dépense", INCOME: "Revenu", TRANSFER: "Virement" } as const

/**
 * Export CSV des transactions avec les mêmes filtres que la page (paramètres d'URL) :
 * seules les transactions visibles par l'utilisateur sont exportées.
 * Montants signés (dépense négative), séparateur « ; », UTF-8 avec BOM : s'ouvre dans Excel.
 */
export async function GET(request: Request) {
  const { user, householdId } = await requireMembership()
  const filters = parseFilters(Object.fromEntries(new URL(request.url).searchParams))

  const rows = await db.transaction.findMany({
    where: buildWhere(householdId, user.id, filters),
    orderBy: [{ date: "desc" }, { createdAt: "desc" }],
    take: MAX_ROWS,
    include: {
      category: { select: { name: true } },
      account: { select: accountNameSelect },
      toAccount: { select: accountNameSelect },
      createdBy: { select: { name: true } },
    },
  })

  const csv = toCsv([
    [
      "Date",
      "Description",
      "Type",
      "Montant",
      "Catégorie",
      "Compte",
      "Compte destination",
      "Étiquettes",
      "Note",
      "Membre",
    ],
    ...rows.map((t) => [
      t.date.toISOString().slice(0, 10),
      csvText(t.description),
      TYPE_LABEL[t.type],
      csvNumber(t.type === "EXPENSE" ? -t.amount.toNumber() : t.amount.toNumber()),
      csvText(t.category?.name ?? ""),
      csvText(maskAccountName(t.account, user.id)!.name),
      csvText(maskAccountName(t.toAccount, user.id)?.name ?? ""),
      csvText(t.tags.join(", ")),
      csvText(t.note ?? ""),
      csvText(t.createdBy.name),
    ]),
  ])

  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="nestly-transactions-${new Date().toISOString().slice(0, 10)}.csv"`,
      "Cache-Control": "no-store",
    },
  })
}
