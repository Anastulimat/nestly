import "server-only"
import { db } from "@/lib/db"
import { projectGoal, todayUtc } from "./projection"

export const HISTORY_SIZE = 5

export async function getGoals(householdId: string) {
  const goals = await db.savingsGoal.findMany({
    where: { householdId },
    include: {
      account: { select: { name: true } },
      contributions: { orderBy: [{ date: "desc" }, { createdAt: "desc" }] },
    },
    orderBy: { createdAt: "asc" },
  })
  const today = todayUtc()

  const items = goals.map((g) => {
    const targetAmount = g.targetAmount.toNumber()
    const projection = projectGoal({
      targetAmount,
      targetDate: g.targetDate,
      today,
      contributions: g.contributions.map((c) => ({ amount: c.amount.toNumber(), date: c.date })),
    })
    return {
      id: g.id,
      name: g.name,
      icon: g.icon,
      color: g.color,
      targetAmount,
      targetDate: g.targetDate,
      accountId: g.accountId,
      accountName: g.account?.name ?? null,
      projection,
      history: g.contributions.slice(0, HISTORY_SIZE).map((c) => ({
        id: c.id,
        amount: c.amount.toNumber(),
        date: c.date,
        note: c.note,
      })),
      historyCount: g.contributions.length,
    }
  })

  // objectifs en cours d'abord (les plus avancés en premier), atteints à la fin
  items.sort(
    (a, b) =>
      Number(a.projection.status === "completed") - Number(b.projection.status === "completed") ||
      b.projection.ratio - a.projection.ratio,
  )

  const round = (n: number) => Math.round(n * 100) / 100
  return {
    items,
    totalSaved: round(items.reduce((s, i) => s + i.projection.saved, 0)),
    totalTarget: round(items.reduce((s, i) => s + i.targetAmount, 0)),
    completed: items.filter((i) => i.projection.status === "completed").length,
  }
}
