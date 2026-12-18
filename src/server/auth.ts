import "server-only"
import { cache } from "react"
import { cookies } from "next/headers"
import { redirect } from "next/navigation"
import { db } from "@/lib/db"
import { hasRole } from "@/lib/permissions"
import type { Role } from "@/generated/prisma/client"
import { ensureRecurringUpToDate } from "./recurring"
import { readSession } from "./session"

export const HOUSEHOLD_COOKIE = "nestly_hh"

export const getCurrentUser = cache(async () => {
  const session = await readSession()
  if (!session) return null
  const user = await db.user.findUnique({
    where: { id: session.userId },
    select: { id: true, email: true, name: true, sessionVersion: true },
  })
  if (!user || user.sessionVersion !== session.sv) return null
  return user
})

export async function requireUser() {
  const user = await getCurrentUser()
  if (!user) redirect("/login")
  return user
}

/** Foyer actif de l'utilisateur ; le cookie n'est qu'une préférence, revalidée en base. */
export const getActiveMembership = cache(async () => {
  const user = await getCurrentUser()
  if (!user) return null
  const preferred = (await cookies()).get(HOUSEHOLD_COOKIE)?.value
  const memberships = await db.membership.findMany({
    where: { userId: user.id },
    include: { household: true },
    orderBy: { createdAt: "asc" },
  })
  return memberships.find((m) => m.householdId === preferred) ?? memberships[0] ?? null
})

/** Garde standard des pages et actions : utilisateur + foyer + rôle minimum. */
export async function requireMembership(min: Role = "CHILD") {
  const user = await requireUser()
  const membership = await getActiveMembership()
  if (!membership) redirect("/onboarding")
  if (!hasRole(membership.role, min)) redirect("/dashboard?denied=1")
  // transactions récurrentes échues : créées avant toute lecture (soldes, listes, budgets)
  await ensureRecurringUpToDate(membership.householdId)
  return { user, membership, household: membership.household, householdId: membership.householdId }
}

export async function setActiveHousehold(householdId: string) {
  ;(await cookies()).set(HOUSEHOLD_COOKIE, householdId, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  })
}
