import "server-only"
import { cache } from "react"
import { occurrenceAt, indexOf, occurrencesBetween } from "@/features/recurring/schedule"
import { todayUtc } from "@/features/goals/projection"
import { db } from "@/lib/db"

/** Garde-fou : nombre maximal d'occurrences créées par règle et par exécution (rattrapage inclus). */
const MAX_PER_RUN = 400

/**
 * Crée les transactions des règles échues (`nextRunDate` ≤ aujourd'hui), rattrapage compris.
 *
 * Idempotent et sûr en concurrence : la contrainte unique (règle, date) écarte les doublons
 * (`skipDuplicates`), et `nextRunDate` n'avance que si personne ne l'a déjà fait.
 * Une règle dont le compte est archivé est ignorée sans avancer : elle rattrapera à la réactivation.
 */
export async function generateDue(opts: { householdId?: string; today?: Date } = {}) {
  const today = opts.today ?? todayUtc()
  const rules = await db.recurringRule.findMany({
    where: {
      isActive: true,
      nextRunDate: { lte: today },
      ...(opts.householdId ? { householdId: opts.householdId } : {}),
    },
    include: {
      account: { select: { isArchived: true } },
      toAccount: { select: { isArchived: true } },
    },
  })

  let created = 0
  for (const rule of rules) {
    if (rule.account.isArchived || rule.toAccount?.isArchived) continue

    const dates = occurrencesBetween(rule, rule.nextRunDate, today, MAX_PER_RUN)
    const last = dates.at(-1)
    // sans occurrence à créer, nextRunDate est déjà au-delà de la date de fin : on ne la déplace pas
    const next = last
      ? occurrenceAt(
          rule.startDate,
          rule.frequency,
          indexOf(rule.startDate, rule.frequency, last) + 1,
        )
      : rule.nextRunDate
    // fin de règle : plus aucune occurrence avant la date de fin
    const finished = rule.endDate !== null && next.getTime() > rule.endDate.getTime()

    await db.$transaction(async (tx) => {
      if (dates.length > 0) {
        const r = await tx.transaction.createMany({
          data: dates.map((date) => ({
            householdId: rule.householdId,
            type: rule.type,
            accountId: rule.accountId,
            toAccountId: rule.toAccountId,
            categoryId: rule.categoryId,
            amount: rule.amount,
            description: rule.description,
            date,
            createdById: rule.createdById,
            recurringRuleId: rule.id,
          })),
          skipDuplicates: true,
        })
        created += r.count
      }
      await tx.recurringRule.updateMany({
        where: { id: rule.id, nextRunDate: rule.nextRunDate },
        data: { nextRunDate: next, ...(finished ? { isActive: false } : {}) },
      })
    })
  }
  return { rules: rules.length, created }
}

/**
 * Rattrapage paresseux : une fois par requête et par foyer, avant la lecture des données.
 * Ne doit jamais faire échouer une page.
 */
export const ensureRecurringUpToDate = cache(async (householdId: string) => {
  try {
    await generateDue({ householdId })
  } catch (error) {
    console.error("[recurring] génération impossible", error)
  }
})
