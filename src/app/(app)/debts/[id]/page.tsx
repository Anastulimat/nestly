import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { AlertTriangle, ArrowLeft, Check, PencilLine, X } from "lucide-react"
import { PageHeader } from "@/components/page-header"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { visibleAccountsWhere } from "@/features/accounts/queries"
import { deletePaymentAction } from "@/features/debts/actions"
import { DEBT_TYPES } from "@/features/debts/constants"
import { DebtDelete } from "@/features/debts/components/debt-delete"
import { DebtDialog } from "@/features/debts/components/debt-dialog"
import { PaymentDialog } from "@/features/debts/components/payment-dialog"
import { getDebt } from "@/features/debts/queries"
import { db } from "@/lib/db"
import { formatMoney } from "@/lib/money"
import { canWrite } from "@/lib/permissions"
import { cn } from "@/lib/utils"
import { requireMembership } from "@/server/auth"

export const metadata: Metadata = { title: "Crédit" }

const fmtDate = (d: Date) => d.toLocaleDateString("fr-FR", { timeZone: "UTC" })

export default async function DebtPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const { user, membership, household, householdId } = await requireMembership()
  const debt = await getDebt(householdId, id)
  if (!debt) notFound()

  const writable = canWrite(membership.role)
  const cur = household.currency
  const T = DEBT_TYPES[debt.type]
  const accounts = await db.account.findMany({
    where: { isArchived: false, ...visibleAccountsWhere(householdId, user.id) },
    select: { id: true, name: true },
    orderBy: { createdAt: "asc" },
  })
  const pct = Math.floor(debt.ratio * 100)

  return (
    <>
      <Link
        href="/debts"
        className="text-muted-foreground hover:text-foreground flex w-fit items-center gap-1 text-sm"
      >
        <ArrowLeft className="size-4" /> Dettes et crédits
      </Link>

      <PageHeader
        title={debt.name}
        description={`${T.label}${debt.lender ? ` · ${debt.lender}` : ""} · ${debt.interestRate} % sur ${debt.termMonths} mois`}
        actions={
          writable && (
            <>
              {!debt.closed && (
                <PaymentDialog
                  debtId={debt.id}
                  debtName={debt.name}
                  defaultAmount={String(debt.next?.payment ?? debt.monthlyPayment)}
                  accounts={accounts}
                  trigger={<Button>Rembourser</Button>}
                />
              )}
              <DebtDialog
                debt={{
                  id: debt.id,
                  name: debt.name,
                  type: debt.type,
                  lender: debt.lender,
                  principal: String(debt.principal),
                  interestRate: String(debt.interestRate),
                  termMonths: String(debt.termMonths),
                  monthlyPayment: String(debt.monthlyPayment),
                  startDate: debt.startDate.toISOString().slice(0, 10),
                }}
                trigger={
                  <Button variant="outline">
                    <PencilLine className="size-4" /> Modifier
                  </Button>
                }
              />
              <DebtDelete id={debt.id} name={debt.name} payments={debt.payments.length} />
            </>
          )
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader>
            <CardDescription>Capital restant dû</CardDescription>
            <CardTitle className="text-2xl tabular-nums">
              {formatMoney(debt.remaining, cur)}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Capital remboursé</CardDescription>
            <CardTitle className="text-2xl text-emerald-600 tabular-nums dark:text-emerald-400">
              {formatMoney(debt.repaidPrincipal, cur)}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Intérêts payés</CardDescription>
            <CardTitle className="text-2xl tabular-nums">
              {formatMoney(debt.interestPaid, cur)}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Intérêts totaux prévus</CardDescription>
            <CardTitle className="text-2xl tabular-nums">
              {formatMoney(debt.totalInterest, cur)}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      <div className="grid gap-2">
        <Progress
          locale="fr-FR"
          value={pct}
          aria-label={`${pct} % du capital remboursé`}
          className="[&_[data-slot=progress-indicator]]:bg-emerald-500 [&_[data-slot=progress-track]]:h-2.5"
        />
        <div className="text-muted-foreground flex flex-wrap items-center justify-between gap-2 text-sm">
          <span>
            {pct} % remboursé · mensualité {formatMoney(debt.monthlyPayment, cur)}
          </span>
          {debt.closed ? (
            <Badge className="bg-emerald-600 font-normal text-white">Soldé</Badge>
          ) : (
            debt.next && (
              <span>
                Prochaine échéance {fmtDate(debt.next.date)} · {formatMoney(debt.next.payment, cur)}
              </span>
            )
          )}
        </div>
        {debt.overdueCount > 0 && !debt.closed && (
          <p className="flex items-center gap-2 text-sm text-amber-600">
            <AlertTriangle className="size-4" />
            {debt.overdueCount} échéance{debt.overdueCount > 1 ? "s" : ""} passée
            {debt.overdueCount > 1 ? "s" : ""} sans remboursement enregistré.
          </p>
        )}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Remboursements enregistrés</CardTitle>
          <CardDescription>
            Le montant est réparti entre intérêts (capital restant × taux mensuel) et capital.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {debt.payments.length === 0 ? (
            <p className="text-muted-foreground text-sm">Aucun remboursement enregistré.</p>
          ) : (
            <div className="overflow-x-auto rounded-lg border">
              <table className="w-full text-sm">
                <thead className="bg-muted/50 text-muted-foreground text-left">
                  <tr>
                    <th className="px-3 py-2 font-medium">Date</th>
                    <th className="px-3 py-2 text-right font-medium">Montant</th>
                    <th className="px-3 py-2 text-right font-medium">Capital</th>
                    <th className="px-3 py-2 text-right font-medium">Intérêts</th>
                    {writable && (
                      <th className="w-10 px-3 py-2">
                        <span className="sr-only">Actions</span>
                      </th>
                    )}
                  </tr>
                </thead>
                <tbody className="divide-y tabular-nums">
                  {[...debt.payments].reverse().map((p) => (
                    <tr key={p.id}>
                      <td className="px-3 py-2 whitespace-nowrap">
                        {fmtDate(p.date)}
                        {p.linked && (
                          <Badge variant="outline" className="ml-2 font-normal">
                            transaction liée
                          </Badge>
                        )}
                      </td>
                      <td className="px-3 py-2 text-right font-medium">
                        {formatMoney(p.amount, cur)}
                      </td>
                      <td className="px-3 py-2 text-right">{formatMoney(p.principalPart, cur)}</td>
                      <td className="text-muted-foreground px-3 py-2 text-right">
                        {formatMoney(p.interestPart, cur)}
                      </td>
                      {writable && (
                        <td className="px-3 py-1">
                          <form action={deletePaymentAction}>
                            <input type="hidden" name="id" value={p.id} />
                            <Button
                              type="submit"
                              variant="ghost"
                              size="icon-sm"
                              aria-label={`Supprimer le remboursement du ${fmtDate(p.date)}`}
                            >
                              <X className="size-3.5" />
                            </Button>
                          </form>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {debt.payments.some((p) => p.linked) && writable && (
            <p className="text-muted-foreground mt-2 text-xs">
              Supprimer un remboursement supprime aussi la dépense liée dans les transactions.
            </p>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Échéancier ({debt.rows.length} mensualité{debt.rows.length > 1 ? "s" : ""})
          </CardTitle>
          <CardDescription>
            Projection à mensualité constante. Une échéance est cochée dès que le capital remboursé
            la couvre.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="max-h-[28rem] overflow-auto rounded-lg border">
            <table className="w-full text-sm">
              <thead className="bg-muted text-muted-foreground sticky top-0 text-left">
                <tr>
                  <th className="px-3 py-2 font-medium">#</th>
                  <th className="px-3 py-2 font-medium">Date</th>
                  <th className="px-3 py-2 text-right font-medium">Mensualité</th>
                  <th className="px-3 py-2 text-right font-medium">Capital</th>
                  <th className="px-3 py-2 text-right font-medium">Intérêts</th>
                  <th className="px-3 py-2 text-right font-medium">Restant dû</th>
                  <th className="px-3 py-2 text-center font-medium">
                    <span className="sr-only">Payée</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y tabular-nums">
                {debt.rows.map((r) => (
                  <tr
                    key={r.n}
                    className={cn(
                      r.paid && "text-muted-foreground",
                      debt.next?.n === r.n && "bg-accent font-medium",
                    )}
                  >
                    <td className="px-3 py-1.5">{r.n}</td>
                    <td className="px-3 py-1.5 whitespace-nowrap">{fmtDate(r.date)}</td>
                    <td className="px-3 py-1.5 text-right">{formatMoney(r.payment, cur)}</td>
                    <td className="px-3 py-1.5 text-right">{formatMoney(r.principal, cur)}</td>
                    <td className="px-3 py-1.5 text-right">{formatMoney(r.interest, cur)}</td>
                    <td className="px-3 py-1.5 text-right">{formatMoney(r.balance, cur)}</td>
                    <td className="px-3 py-1.5 text-center">
                      {r.paid && <Check className="mx-auto size-4 text-emerald-600" />}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </>
  )
}
