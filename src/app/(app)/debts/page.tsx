import type { Metadata } from "next"
import Link from "next/link"
import { AlertTriangle, Banknote, CalendarClock, Landmark, Plus, Scale } from "lucide-react"
import { EmptyState } from "@/components/empty-state"
import { PageHeader } from "@/components/page-header"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { visibleAccountsWhere } from "@/features/accounts/queries"
import { DEBT_TYPES } from "@/features/debts/constants"
import { DebtDialog } from "@/features/debts/components/debt-dialog"
import { PaymentDialog } from "@/features/debts/components/payment-dialog"
import { getNetWorth } from "@/features/debts/queries"
import { db } from "@/lib/db"
import { formatMoney } from "@/lib/money"
import { canWrite } from "@/lib/permissions"
import { cn } from "@/lib/utils"
import { requireMembership } from "@/server/auth"

export const metadata: Metadata = { title: "Dettes et crédits" }

const fmtMonth = (d: Date) =>
  d.toLocaleDateString("fr-FR", { month: "long", year: "numeric", timeZone: "UTC" })

export default async function DebtsPage() {
  const { user, membership, household, householdId } = await requireMembership()
  const writable = canWrite(membership.role)
  const cur = household.currency

  const [worth, accounts] = await Promise.all([
    getNetWorth(householdId, user.id),
    db.account.findMany({
      where: { isArchived: false, ...visibleAccountsWhere(householdId, user.id) },
      select: { id: true, name: true },
      orderBy: { createdAt: "asc" },
    }),
  ])
  const { debts } = worth

  const addButton = (
    <DebtDialog
      trigger={
        <Button>
          <Plus className="size-4" /> Nouveau crédit
        </Button>
      }
    />
  )

  return (
    <>
      <PageHeader
        title="Dettes et crédits"
        description="Suivez vos emprunts, leur échéancier et votre patrimoine net."
        actions={writable && debts.length > 0 ? addButton : undefined}
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader>
            <CardDescription>Actifs (comptes)</CardDescription>
            <CardTitle className="text-2xl tabular-nums">
              {formatMoney(worth.assets, cur)}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Dettes restantes</CardDescription>
            <CardTitle className="text-2xl text-red-600 tabular-nums dark:text-red-400">
              {formatMoney(worth.liabilities, cur)}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription className="flex items-center gap-1.5">
              <Scale className="size-3.5" /> Patrimoine net
            </CardDescription>
            <CardTitle
              className={cn(
                "text-2xl tabular-nums",
                worth.netWorth < 0
                  ? "text-red-600 dark:text-red-400"
                  : "text-emerald-600 dark:text-emerald-400",
              )}
            >
              {formatMoney(worth.netWorth, cur)}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>
      <p className="text-muted-foreground -mt-2 text-xs">
        Patrimoine net = soldes de vos comptes actifs visibles − capital restant dû. Les objectifs
        d&apos;épargne ne sont pas comptés pour éviter les doublons.
      </p>

      {debts.length === 0 ? (
        <EmptyState
          icon={Landmark}
          title="Aucun crédit"
          description={
            writable
              ? "Ajoutez un prêt immobilier, un crédit auto… pour suivre le capital restant dû et l'échéancier."
              : "Aucun crédit n'a été enregistré pour ce foyer."
          }
          action={writable && addButton}
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {debts.map((d) => {
            const T = DEBT_TYPES[d.type]
            return (
              <Card key={d.id}>
                <CardHeader>
                  <CardTitle className="flex items-center gap-3 text-base">
                    <span className="bg-accent text-accent-foreground flex size-8 shrink-0 items-center justify-center rounded-lg">
                      <T.icon className="size-4" />
                    </span>
                    <span className="grid">
                      <Link href={`/debts/${d.id}`} className="hover:underline">
                        {d.name}
                      </Link>
                      <span className="text-muted-foreground text-xs font-normal">
                        {T.label}
                        {d.lender && ` · ${d.lender}`}
                      </span>
                    </span>
                    {d.closed && (
                      <Badge className="ml-auto bg-emerald-600 font-normal text-white">Soldé</Badge>
                    )}
                  </CardTitle>
                </CardHeader>
                <CardContent className="grid gap-3">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-xl font-semibold tabular-nums">
                      {formatMoney(d.remaining, cur)}
                      <span className="text-muted-foreground ml-1 text-sm font-normal">
                        restants
                      </span>
                    </span>
                    <span className="text-muted-foreground text-sm tabular-nums">
                      sur {formatMoney(d.principal, cur)}
                    </span>
                  </div>
                  <Progress
                    locale="fr-FR"
                    value={Math.floor(d.ratio * 100)}
                    aria-label={`${d.name} : ${Math.floor(d.ratio * 100)} % remboursé`}
                    className="[&_[data-slot=progress-indicator]]:bg-emerald-500 [&_[data-slot=progress-track]]:h-2"
                  />
                  <ul className="text-muted-foreground grid gap-1 text-sm">
                    <li className="flex items-start gap-2">
                      <Banknote className="mt-0.5 size-4 shrink-0" />
                      <span>
                        {formatMoney(d.monthlyPayment, cur)} / mois · {d.interestRate} %
                      </span>
                    </li>
                    {!d.closed && d.endDate && (
                      <li className="flex items-start gap-2">
                        <CalendarClock className="mt-0.5 size-4 shrink-0" />
                        <span>
                          Fin prévue {fmtMonth(d.endDate)}
                          {d.next &&
                            ` · prochaine échéance ${d.next.date.toLocaleDateString("fr-FR", { timeZone: "UTC" })}`}
                        </span>
                      </li>
                    )}
                    {d.overdueCount > 0 && !d.closed && (
                      <li className="flex items-start gap-2 text-amber-600">
                        <AlertTriangle className="mt-0.5 size-4 shrink-0" />
                        <span>
                          {d.overdueCount} échéance{d.overdueCount > 1 ? "s" : ""} passée
                          {d.overdueCount > 1 ? "s" : ""} sans remboursement enregistré
                        </span>
                      </li>
                    )}
                  </ul>
                  <div className="flex gap-2">
                    <Link
                      href={`/debts/${d.id}`}
                      className={cn(buttonVariants({ variant: "outline" }), "flex-1")}
                    >
                      Détail et échéancier
                    </Link>
                    {writable && !d.closed && (
                      <PaymentDialog
                        debtId={d.id}
                        debtName={d.name}
                        defaultAmount={String(d.next?.payment ?? d.monthlyPayment)}
                        accounts={accounts}
                        trigger={<Button className="flex-1">Rembourser</Button>}
                      />
                    )}
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}
    </>
  )
}
