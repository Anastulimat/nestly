import "dotenv/config"
import { PrismaPg } from "@prisma/adapter-pg"
import { hash } from "@node-rs/argon2"
import { PrismaClient } from "../src/generated/prisma/client"
import { DEFAULT_CATEGORIES } from "../src/lib/default-categories"
import { ACCOUNT_TYPE_COLORS } from "../src/features/accounts/colors"

const db = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }) })

const monthStart = (offset: number) => {
  const d = new Date()
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + offset, 1))
}
const day = (offset: number, dom: number) => {
  const m = monthStart(offset)
  return new Date(Date.UTC(m.getUTCFullYear(), m.getUTCMonth(), dom))
}

async function main() {
  if (process.env.NODE_ENV === "production") throw new Error("Seed de démo interdit en production")
  if (await db.user.findUnique({ where: { email: "demo@nestly.local" } })) {
    console.log("Données de démo déjà présentes.")
    return
  }
  const passwordHash = await hash("Demo-Nestly-2026!")
  const user = await db.user.create({ data: { email: "demo@nestly.local", name: "Alex Demo", passwordHash } })
  const household = await db.household.create({
    data: {
      name: "Famille Demo",
      memberships: { create: { userId: user.id, role: "ADMIN" } },
      categories: { create: DEFAULT_CATEGORIES.map((c) => ({ ...c })) },
    },
    include: { categories: true },
  })
  const cat = (n: string) => household.categories.find((c) => c.name === n)!.id

  const checking = await db.account.create({
    data: { householdId: household.id, name: "Compte joint", type: "CHECKING", color: ACCOUNT_TYPE_COLORS.CHECKING, initialBalance: 2500 },
  })
  const savings = await db.account.create({
    data: { householdId: household.id, name: "Livret A", type: "SAVINGS", color: ACCOUNT_TYPE_COLORS.SAVINGS, initialBalance: 8000 },
  })

  const tx = (offset: number, dom: number, type: "INCOME" | "EXPENSE", amount: number, description: string, category: string) => ({
    householdId: household.id, accountId: checking.id, createdById: user.id,
    type, amount, description, categoryId: cat(category), date: day(offset, dom),
  })
  const data = []
  for (const o of [-2, -1, 0]) {
    data.push(
      tx(o, 1, "INCOME", 3200, "Salaire", "Salaire"),
      tx(o, 2, "EXPENSE", 950, "Loyer", "Logement"),
      tx(o, 5, "EXPENSE", 142.5, "Supermarché", "Courses"),
      tx(o, 12, "EXPENSE", 68.9, "Restaurant", "Restaurants"),
      tx(o, 15, "EXPENSE", 54, "Carburant", "Transport"),
      tx(o, 18, "EXPENSE", 39.99, "Streaming et téléphone", "Abonnements"),
    )
  }
  await db.transaction.createMany({ data })
  await db.budget.createMany({
    data: [["Courses", 450], ["Restaurants", 120], ["Transport", 150], ["Loisirs", 100]].map(([n, a]) => ({
      householdId: household.id, categoryId: cat(n as string), month: monthStart(0), amount: a as number,
    })),
  })
  const goal = await db.savingsGoal.create({
    data: { householdId: household.id, accountId: savings.id, name: "Vacances d'été", targetAmount: 3000, targetDate: day(6, 1), icon: "plane" },
  })
  await db.goalContribution.create({ data: { goalId: goal.id, amount: 750, date: day(0, 3) } })
  await db.debt.create({
    data: {
      householdId: household.id, name: "Prêt immobilier", type: "MORTGAGE", lender: "Banque Demo",
      principal: 180000, interestRate: 3.2, termMonths: 240, monthlyPayment: 1016.4, startDate: day(-12, 5),
    },
  })
  console.log("Seed OK — demo@nestly.local / Demo-Nestly-2026!")
}

main().finally(() => db.$disconnect())
