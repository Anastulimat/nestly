import "server-only"
import { Prisma } from "@/generated/prisma/client"
import { accountNameSelect, maskAccountName } from "@/features/accounts/queries"
import { db } from "@/lib/db"
import { filtersSchema, type Filters } from "./schemas"

export const PAGE_SIZE = 20

export function parseFilters(raw: Record<string, string | string[] | undefined>): Filters {
  const clean = Object.fromEntries(
    Object.entries(raw).filter(
      (e): e is [string, string] => typeof e[1] === "string" && e[1] !== "",
    ),
  )
  const parsed = filtersSchema.safeParse(clean)
  return parsed.success ? parsed.data : filtersSchema.parse({})
}

export function buildWhere(
  householdId: string,
  userId: string,
  f: Filters,
): Prisma.TransactionWhereInput {
  const visible: Prisma.AccountWhereInput = { OR: [{ isShared: true }, { ownerId: userId }] }
  const and: Prisma.TransactionWhereInput[] = [
    { householdId },
    { OR: [{ account: visible }, { toAccount: visible }] },
  ]
  if (f.q)
    and.push({
      OR: [
        { description: { contains: f.q, mode: "insensitive" } },
        { note: { contains: f.q, mode: "insensitive" } },
      ],
    })
  if (f.account) and.push({ OR: [{ accountId: f.account }, { toAccountId: f.account }] })
  if (f.category) and.push({ categoryId: f.category === "none" ? null : f.category })
  if (f.type) and.push({ type: f.type })
  // « privés » : uniquement mes propres comptes privés ; « communs » : comptes communs du foyer
  if (f.visibility)
    and.push({
      account:
        f.visibility === "shared" ? { isShared: true } : { isShared: false, ownerId: userId },
    })
  if (f.member) and.push({ createdById: f.member })
  if (f.tag) and.push({ tags: { has: f.tag } })
  if (f.from) and.push({ date: { gte: new Date(f.from) } })
  if (f.to) and.push({ date: { lte: new Date(f.to) } })
  return { AND: and }
}

export async function getTransactionsPage(householdId: string, userId: string, f: Filters) {
  const where = buildWhere(householdId, userId, f)
  const orderBy: Prisma.TransactionOrderByWithRelationInput[] =
    f.sort === "amount"
      ? [{ amount: f.dir }, { date: "desc" }]
      : [{ date: f.dir }, { createdAt: f.dir }]

  const [total, items, sums] = await Promise.all([
    db.transaction.count({ where }),
    db.transaction.findMany({
      where,
      orderBy,
      skip: (f.page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
      include: {
        category: { select: { id: true, name: true, color: true, icon: true } },
        account: { select: accountNameSelect },
        toAccount: { select: accountNameSelect },
        createdBy: { select: { name: true } },
      },
    }),
    db.transaction.groupBy({ by: ["type"], where, _sum: { amount: true } }),
  ])
  const sum = (t: "INCOME" | "EXPENSE") =>
    sums.find((s) => s.type === t)?._sum.amount?.toNumber() ?? 0

  // totaux de chaque jour affiché, sur tout le jeu filtré (un jour peut déborder sur la page suivante)
  const dates = [...new Set(items.map((t) => t.date.getTime()))].map((ms) => new Date(ms))
  const perDay = dates.length
    ? await db.transaction.groupBy({
        by: ["date", "type"],
        where: { AND: [where, { date: { in: dates } }] },
        _sum: { amount: true },
      })
    : []
  const daily: Record<string, number> = {}
  for (const r of perDay) {
    if (r.type === "TRANSFER") continue
    const key = r.date.toISOString().slice(0, 10)
    const v = r._sum.amount?.toNumber() ?? 0
    daily[key] = Math.round(((daily[key] ?? 0) + (r.type === "INCOME" ? v : -v)) * 100) / 100
  }
  return {
    total,
    items: items.map((t) => ({
      ...t,
      account: maskAccountName(t.account, userId)!,
      toAccount: maskAccountName(t.toAccount, userId),
    })),
    /** résultat net (revenus − dépenses) de chaque jour, clé AAAA-MM-JJ ; les virements sont ignorés */
    daily,
    income: sum("INCOME"),
    expense: sum("EXPENSE"),
    pages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
  }
}
