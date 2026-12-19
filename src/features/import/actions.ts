"use server"

import { revalidatePath } from "next/cache"
import { visibleAccountsWhere } from "@/features/accounts/queries"
import { db } from "@/lib/db"
import { requireMembership } from "@/server/auth"
import { loadRules } from "@/server/categorize"
import { matchRule } from "@/features/rules/match"
import { findDuplicates } from "./duplicates"
import { importSchema } from "./schemas"

export type PreviewResult =
  { error: string } | { error?: undefined; rows: { duplicate: boolean; category: string | null }[] }
export type ImportResult = { error?: string; imported?: number; skipped?: number }

const round = (n: number) => Math.round(n * 100) / 100

/** Valide l'entrée et le compte cible (visible, actif) ; renvoie aussi un résolveur de catégories. */
async function prepare(input: unknown) {
  const { user, householdId } = await requireMembership("MEMBER")
  const parsed = importSchema.safeParse(input)
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Fichier invalide." }
  const { accountId } = parsed.data
  const account = await db.account.findFirst({
    where: { id: accountId, isArchived: false, ...visibleAccountsWhere(householdId, user.id) },
    select: { id: true },
  })
  if (!account) return { error: "Compte introuvable ou archivé." }

  const categories = await db.category.findMany({
    where: { householdId },
    select: { id: true, name: true, type: true },
  })
  const byName = new Map(categories.map((c) => [`${c.type}|${c.name.toLowerCase()}`, c]))
  const byId = new Map(categories.map((c) => [c.id, c]))
  const rules = await loadRules(householdId)
  /** Catégorie du fichier si elle existe ; sinon règles automatiques d'après la description. */
  const resolve = (name: string | null, amount: number, description = "") => {
    const type = amount < 0 ? "EXPENSE" : "INCOME"
    const named = name ? byName.get(`${type}|${name.toLowerCase()}`) : undefined
    if (named) return named
    const hit = matchRule(description, type, rules)
    return hit ? (byId.get(hit.categoryId) ?? null) : null
  }

  const rows = parsed.data.rows.map((r) => ({ ...r, amount: round(r.amount) }))
  return { user, householdId, accountId, rows, resolve }
}

/** Aperçu : doublons probables et catégories reconnues, sans rien écrire. */
export async function previewImportAction(input: unknown): Promise<PreviewResult> {
  const p = await prepare(input)
  if ("error" in p) return { error: p.error! }
  const dup = await findDuplicates(p.householdId, p.accountId, p.rows)
  return {
    rows: p.rows.map((r, i) => ({
      duplicate: dup[i],
      category: p.resolve(r.category, r.amount, r.description)?.name ?? null,
    })),
  }
}

/** Importe les lignes cochées. Le sens (dépense / revenu) vient du signe du montant. */
export async function importTransactionsAction(input: unknown): Promise<ImportResult> {
  const p = await prepare(input)
  if ("error" in p) return { error: p.error }
  const chosen = p.rows.filter((r) => r.selected)
  if (chosen.length === 0) return { error: "Aucune ligne sélectionnée." }

  const { count } = await db.transaction.createMany({
    data: chosen.map((r) => ({
      householdId: p.householdId,
      accountId: p.accountId,
      createdById: p.user.id,
      type: r.amount < 0 ? ("EXPENSE" as const) : ("INCOME" as const),
      amount: Math.abs(r.amount).toFixed(2),
      date: new Date(r.date),
      description: r.description,
      categoryId: p.resolve(r.category, r.amount, r.description)?.id ?? null,
    })),
  })
  for (const path of ["/transactions", "/accounts", "/dashboard", "/budgets", "/reports"])
    revalidatePath(path)
  return { imported: count, skipped: p.rows.length - chosen.length }
}
