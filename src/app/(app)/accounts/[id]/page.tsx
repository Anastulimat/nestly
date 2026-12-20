import type { Metadata } from "next"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ArrowLeft, ArrowLeftRight, Lock, Pencil, Users } from "lucide-react"
import { PageHeader } from "@/components/page-header"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { ArchiveButton, DeleteButton } from "@/features/accounts/components/account-actions"
import { AccountDialog } from "@/features/accounts/components/account-dialog"
import { TransferDialog } from "@/features/accounts/components/transfer-dialog"
import { ACCOUNT_TYPES } from "@/features/accounts/constants"
import { getBalances, visibleAccountsWhere } from "@/features/accounts/queries"
import { CategoryChip } from "@/lib/category-icons"
import { db } from "@/lib/db"
import { moneyNode } from "@/components/money"
import { canWrite } from "@/lib/permissions"
import { cn } from "@/lib/utils"
import { requireMembership } from "@/server/auth"

export const metadata: Metadata = { title: "Compte" }

export default async function AccountPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const { user, membership, household, householdId } = await requireMembership()
  const account = await db.account.findFirst({
    where: { id, ...visibleAccountsWhere(householdId, user.id) },
    include: { owner: { select: { name: true } } },
  })
  if (!account) notFound()

  const [delta, others, recent] = await Promise.all([
    getBalances(householdId, [id]),
    db.account.findMany({
      where: { isArchived: false, ...visibleAccountsWhere(householdId, user.id) },
      select: { id: true, name: true, color: true },
      orderBy: { createdAt: "asc" },
    }),
    db.transaction.findMany({
      where: { householdId, OR: [{ accountId: id }, { toAccountId: id }] },
      include: {
        category: { select: { name: true, icon: true, color: true } },
        account: { select: { name: true } },
        toAccount: { select: { name: true } },
      },
      orderBy: [{ date: "desc" }, { createdAt: "desc" }],
      take: 20,
    }),
  ])
  const balance = account.initialBalance.plus(delta.get(id) ?? 0).toNumber()
  const cur = household.currency
  const T = ACCOUNT_TYPES[account.type]
  const isOwner = account.ownerId === user.id
  const writable = canWrite(membership.role)
  const canEdit = writable && (isOwner || (account.isShared && membership.role === "ADMIN"))

  return (
    <>
      <Link
        href="/accounts"
        className="text-muted-foreground hover:text-foreground -mb-2 inline-flex w-fit items-center gap-1 text-sm"
      >
        <ArrowLeft className="size-4" /> Tous les comptes
      </Link>
      <PageHeader
        title={account.name}
        description={`${T.label}${account.owner ? ` · créé par ${account.owner.name}` : ""}`}
        actions={
          <>
            {writable && !account.isArchived && others.length >= 2 && (
              <TransferDialog
                accounts={others}
                fromId={id}
                trigger={
                  <Button variant="outline">
                    <ArrowLeftRight className="size-4" /> Virement
                  </Button>
                }
              />
            )}
            {canEdit && (
              <AccountDialog
                trigger={
                  <Button variant="outline">
                    <Pencil className="size-4" /> Modifier
                  </Button>
                }
                account={{
                  id,
                  name: account.name,
                  type: account.type,
                  isShared: account.isShared,
                  initialBalance: account.initialBalance.toString(),
                  canChangeVisibility: isOwner,
                }}
              />
            )}
          </>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <Badge variant="secondary" className="gap-1">
          {account.isShared ? <Users className="size-3" /> : <Lock className="size-3" />}
          {account.isShared ? "Commun" : "Privé"}
        </Badge>
        {account.isArchived && <Badge variant="outline">Archivé</Badge>}
      </div>

      <Card>
        <CardHeader>
          <CardDescription>Solde actuel</CardDescription>
          <CardTitle className={cn("text-4xl tabular-nums", balance < 0 && "text-destructive")}>
            {moneyNode(balance, cur)}
          </CardTitle>
          <CardDescription>
            Solde initial : {moneyNode(account.initialBalance, cur)}
          </CardDescription>
        </CardHeader>
      </Card>

      <Card>
        <CardHeader>
          <div className="flex items-center justify-between gap-2">
            <CardTitle>Dernières opérations</CardTitle>
            <Link
              href={`/transactions?account=${id}`}
              className="text-primary text-sm hover:underline"
            >
              Tout voir
            </Link>
          </div>
          <CardDescription>Les 20 plus récentes.</CardDescription>
        </CardHeader>
        <CardContent>
          {recent.length === 0 ? (
            <p className="text-muted-foreground py-6 text-center text-sm">
              Aucune opération sur ce compte.
            </p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead className="hidden sm:table-cell">Catégorie</TableHead>
                  <TableHead className="text-right">Montant</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recent.map((t) => {
                  const sign =
                    t.type === "INCOME" || (t.type === "TRANSFER" && t.toAccountId === id) ? 1 : -1
                  return (
                    <TableRow key={t.id}>
                      <TableCell className="whitespace-nowrap">
                        {t.date.toLocaleDateString("fr-FR", { timeZone: "UTC" })}
                      </TableCell>
                      <TableCell>{t.description}</TableCell>
                      <TableCell className="hidden sm:table-cell">
                        {t.type === "TRANSFER" ? (
                          <Badge variant="outline">Virement</Badge>
                        ) : t.category ? (
                          <CategoryChip
                            name={t.category.name}
                            icon={t.category.icon}
                            color={t.category.color}
                          />
                        ) : (
                          <span className="text-muted-foreground">—</span>
                        )}
                      </TableCell>
                      <TableCell
                        className={cn(
                          "text-right font-medium tabular-nums",
                          sign > 0 && "text-emerald-600 dark:text-emerald-400",
                          t.type === "EXPENSE" && "text-red-600 dark:text-red-400",
                        )}
                      >
                        {sign > 0 ? "+" : "−"}
                        {moneyNode(t.amount, cur)}
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {canEdit && (
        <div className="flex flex-wrap gap-2">
          <ArchiveButton id={id} archived={account.isArchived} />
          <DeleteButton id={id} name={account.name} />
        </div>
      )}
    </>
  )
}
