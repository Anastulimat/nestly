import { AreaLine } from "@/components/charts"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { moneyNode } from "@/components/money"
import { cn } from "@/lib/utils"

type Point = { label: string; value: number }

/**
 * Vue d'ensemble de l'épargne sur 12 mois : taux d'épargne mensuel (part des revenus non dépensée)
 * et évolution du solde des comptes d'épargne et de placement.
 */
export function SavingsOverview({
  rates,
  balances,
  currency,
}: {
  /** taux d'épargne par mois en % ; `null` quand le mois n'a aucun revenu */
  rates: { label: string; value: number | null }[]
  /** solde épargne en fin de mois ; vide s'il n'y a aucun compte épargne */
  balances: Point[]
  currency: string
}) {
  const known = rates.filter((r): r is Point => r.value !== null)
  const avg = known.length ? known.reduce((s, r) => s + r.value, 0) / known.length : null
  const last = rates.at(-1)?.value ?? null
  const gap = avg !== null && last !== null ? Math.round((last - avg) * 10) / 10 : null
  const from = balances[0]?.value ?? 0
  const to = balances.at(-1)?.value ?? 0
  const growth = Math.round((to - from) * 100) / 100

  return (
    <section aria-label="Vue d'ensemble de l'épargne" className="grid gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Taux d&apos;épargne</CardTitle>
          <CardDescription>
            {avg === null
              ? "Aucun revenu sur les 12 derniers mois."
              : `Moyenne sur 12 mois : ${Math.round(avg)} %`}
            {gap !== null && gap !== 0 && (
              <>
                {" · "}
                <span
                  className={cn(
                    "font-medium",
                    gap > 0
                      ? "text-emerald-600 dark:text-emerald-400"
                      : "text-red-600 dark:text-red-400",
                  )}
                >
                  ce mois-ci {gap > 0 ? "+" : "−"}
                  {Math.abs(gap)} pt vs moyenne
                </span>
              </>
            )}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <AreaLine
            width={520}
            currency={currency}
            unit="percent"
            title="Taux d'épargne mensuel, 12 derniers mois"
            data={rates.map((r) => ({ label: r.label, value: r.value ?? 0 }))}
          />
          <p className="text-muted-foreground mt-2 text-xs">
            Part des revenus du mois qui n&apos;a pas été dépensée (un mois sans revenu compte pour
            0 %).
          </p>
        </CardContent>
      </Card>

      {balances.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Évolution de l&apos;épargne</CardTitle>
            <CardDescription>
              Solde des comptes d&apos;épargne et de placement : {moneyNode(to, currency)}
              {growth !== 0 && (
                <>
                  {" · "}
                  <span
                    className={cn(
                      "font-medium",
                      growth > 0
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-red-600 dark:text-red-400",
                    )}
                  >
                    {growth > 0 ? "+" : "−"}
                    {moneyNode(Math.abs(growth), currency)} sur 12 mois
                  </span>
                </>
              )}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <AreaLine
              width={520}
              currency={currency}
              title="Solde de l'épargne, 12 derniers mois"
              data={balances}
            />
          </CardContent>
        </Card>
      )}
    </section>
  )
}
