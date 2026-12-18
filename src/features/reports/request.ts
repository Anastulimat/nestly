import "server-only"
import { db } from "@/lib/db"
import { resolvePeriod } from "./period"

type Raw = Record<string, string | string[] | undefined>
const one = (v: string | string[] | undefined) => (typeof v === "string" ? v : undefined)

/**
 * Paramètres d'un rapport (page et PDF) : période et membre.
 * Le membre n'est retenu que s'il appartient bien au foyer actif (sinon ignoré).
 */
export async function resolveReportRequest(householdId: string, raw: Raw) {
  const period = resolvePeriod({
    period: one(raw.period),
    month: one(raw.month),
    year: one(raw.year),
  })
  const members = (
    await db.membership.findMany({
      where: { householdId },
      select: { user: { select: { id: true, name: true } } },
      orderBy: { createdAt: "asc" },
    })
  ).map((m) => m.user)
  const member = members.find((m) => m.id === one(raw.member)) ?? null
  return { period, members, member }
}

/** Query string d'un rapport (liens de navigation et d'export). */
export function reportQuery(p: { kind: string; key: string }, memberId?: string | null) {
  const q = new URLSearchParams({ period: p.kind, [p.kind === "year" ? "year" : "month"]: p.key })
  if (memberId) q.set("member", memberId)
  return q.toString()
}
