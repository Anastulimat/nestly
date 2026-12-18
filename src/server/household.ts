import "server-only"
import { db } from "@/lib/db"
import { DEFAULT_CATEGORIES } from "@/lib/default-categories"

export function createHouseholdFor(userId: string, name: string) {
  return db.household.create({
    data: {
      name,
      memberships: { create: { userId, role: "ADMIN" } },
      categories: { create: DEFAULT_CATEGORIES.map((c) => ({ ...c })) },
    },
  })
}
