import "server-only"
import { Prisma } from "@/generated/prisma/client"
import { db } from "@/lib/db"

/** Comptes visibles : communs du foyer + comptes privés dont l'utilisateur est propriétaire. */
export const visibleAccountsWhere = (
  householdId: string,
  userId: string,
): Prisma.AccountWhereInput => ({
  householdId,
  OR: [{ isShared: true }, { ownerId: userId }],
})

/** Nom affiché à la place de celui d'un compte privé d'un autre membre. */
export const HIDDEN_ACCOUNT_NAME = "Compte privé"

/** Champs à sélectionner pour pouvoir masquer le nom d'un compte (voir `maskAccountName`). */
export const accountNameSelect = { name: true, isShared: true, ownerId: true } as const

/**
 * Un virement entre un compte privé et un compte commun est visible de tous les membres :
 * le nom du compte privé d'un autre membre ne doit pas fuiter.
 */
export function maskAccountName<
  A extends { name: string; isShared: boolean; ownerId: string | null },
>(account: A | null, userId: string) {
  if (!account) return null
  const visible = account.isShared || account.ownerId === userId
  return { name: visible ? account.name : HIDDEN_ACCOUNT_NAME }
}

/** Solde = solde initial + revenus − dépenses − virements sortants + virements entrants. */
export async function getBalances(householdId: string, accountIds: string[]) {
  if (accountIds.length === 0) return new Map<string, Prisma.Decimal>()
  const [byAccount, incoming] = await Promise.all([
    db.transaction.groupBy({
      by: ["accountId", "type"],
      where: { householdId, accountId: { in: accountIds } },
      _sum: { amount: true },
    }),
    db.transaction.groupBy({
      by: ["toAccountId"],
      where: { householdId, type: "TRANSFER", toAccountId: { in: accountIds } },
      _sum: { amount: true },
    }),
  ])
  const delta = new Map<string, Prisma.Decimal>()
  const add = (id: string, v: Prisma.Decimal) =>
    delta.set(id, (delta.get(id) ?? new Prisma.Decimal(0)).plus(v))
  for (const r of byAccount) {
    const amount = r._sum.amount ?? new Prisma.Decimal(0)
    add(r.accountId, r.type === "INCOME" ? amount : amount.negated())
  }
  for (const r of incoming)
    if (r.toAccountId) add(r.toAccountId, r._sum.amount ?? new Prisma.Decimal(0))
  return delta
}

export async function getAccountsWithBalances(householdId: string, userId: string) {
  const accounts = await db.account.findMany({
    where: visibleAccountsWhere(householdId, userId),
    include: {
      owner: { select: { name: true } },
      _count: { select: { transactions: true, transfersIn: true } },
    },
    orderBy: [{ isArchived: "asc" }, { createdAt: "asc" }],
  })
  const delta = await getBalances(
    householdId,
    accounts.map((a) => a.id),
  )
  return accounts.map((a) => ({
    ...a,
    balance: a.initialBalance.plus(delta.get(a.id) ?? 0),
  }))
}
