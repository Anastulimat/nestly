import "server-only"
import { Prisma } from "@/generated/prisma/client"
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
        account: { select: { name: true } },
        toAccount: { select: { name: true } },
        createdBy: { select: { name: true } },
      },
    }),
    db.transaction.groupBy({ by: ["type"], where, _sum: { amount: true } }),
  ])
  const sum = (t: "INCOME" | "EXPENSE") =>
    sums.find((s) => s.type === t)?._sum.amount?.toNumber() ?? 0
  return {
    total,
    items,
    income: sum("INCOME"),
    expense: sum("EXPENSE"),
    pages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
  }
}
