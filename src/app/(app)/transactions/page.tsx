import type { Metadata } from "next"
import Link from "next/link"
import {
  ArrowDown,
  ArrowLeftRight,
  ArrowUp,
  ChevronLeft,
  ChevronRight,
  Download,
  Plus,
  Receipt,
  Repeat,
  Tags,
  Upload,
} from "lucide-react"
import { EmptyState } from "@/components/empty-state"
import { PageHeader } from "@/components/page-header"
import { Badge } from "@/components/ui/badge"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import { visibleAccountsWhere } from "@/features/accounts/queries"
import { TransactionFilters } from "@/features/transactions/components/filters"
import { RowActions } from "@/features/transactions/components/row-actions"
import { TransactionDialog } from "@/features/transactions/components/transaction-dialog"
import { getTransactionsPage, PAGE_SIZE, parseFilters } from "@/features/transactions/queries"
import { CategoryIcon } from "@/lib/category-icons"
import { db } from "@/lib/db"
import { formatMoney } from "@/lib/money"
import { canWrite } from "@/lib/permissions"
import { cn } from "@/lib/utils"
import { requireMembership } from "@/server/auth"

export const metadata: Metadata = { title: "Transactions" }

export default async function TransactionsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const raw = await searchParams
  const f = parseFilters(raw)
  const { user, membership, household, householdId } = await requireMembership()
  const writable = canWrite(membership.role)
  const cur = household.currency

  const [accounts, categories, members, page] = await Promise.all([
    db.account.findMany({
      where: visibleAccountsWhere(householdId, user.id),
      select: { id: true, name: true, isArchived: true, color: true },
      orderBy: { createdAt: "asc" },
    }),
    db.category.findMany({
      where: { householdId },
      select: { id: true, name: true, type: true, icon: true, color: true },
      orderBy: [{ type: "asc" }, { name: "asc" }],
    }),
    db.membership.findMany({
      where: { householdId },
      select: { user: { select: { id: true, name: true } } },
      orderBy: { createdAt: "asc" },
    }),
    getTransactionsPage(householdId, user.id, f),
  ])
  const activeAccounts = accounts.filter((a) => !a.isArchived)
  const hasFilters = Object.keys(raw).some(
    (k) => k !== "page" && k !== "sort" && k !== "dir" && raw[k],
  )

  const href = (over: Record<string, string | number | undefined>) => {
    const p = new URLSearchParams()
    for (const [k, v] of Object.entries({ ...raw, ...over }))
      if (typeof v === "string" || typeof v === "number") if (v !== "") p.set(k, String(v))
    return `/transactions?${p.toString()}`
  }
  const sortLink = (key: "date" | "amount", label: string, right = false) => {
    const current = f.sort === key
    const dir = current && f.dir === "desc" ? "asc" : "desc"
    return (
      <Link
        href={href({ sort: key, dir, page: 1 })}
        className={cn(
          "hover:text-foreground inline-flex items-center gap-1",
          right && "flex-row-reverse",
        )}
      >
        {label}
        {current &&
          (f.dir === "desc" ? <ArrowDown className="size-3" /> : <ArrowUp className="size-3" />)}
      </Link>
    )
  }

  const addButton = (
    <TransactionDialog
      accounts={activeAccounts}
      categories={categories}
      trigger={
        <Button disabled={activeAccounts.length === 0}>
          <Plus className="size-4" /> Nouvelle transaction
        </Button>
      }
    />
  )

  return (
    <>
      <PageHeader
        title="Transactions"
        description="Revenus, dépenses et virements de votre foyer."
        actions={
          <>
            <Link href="/settings/categories" className={buttonVariants({ variant: "outline" })}>
              <Tags className="size-4" /> Catégories
            </Link>
            {writable && (
              <Link href="/transactions/import" className={buttonVariants({ variant: "outline" })}>
                <Upload className="size-4" /> Importer
              </Link>
            )}
            <a
              href={`/transactions/export?${new URLSearchParams(
                Object.entries(raw).filter(
                  (e): e is [string, string] =>
                    typeof e[1] === "string" &&
                    e[1] !== "" &&
                    !["page", "sort", "dir"].includes(e[0]),
                ),
              ).toString()}`}
              className={buttonVariants({ variant: "outline" })}
            >
              <Download className="size-4" /> Exporter
            </a>
            {writable && addButton}
          </>
        }
      />

      <TransactionFilters
        accounts={accounts}
        categories={categories}
        members={members.map((m) => m.user)}
      />

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader>
            <CardDescription>Revenus</CardDescription>
            <CardTitle className="text-2xl text-emerald-600 tabular-nums dark:text-emerald-400">
              {page.income > 0 && "+"}
              {formatMoney(page.income, cur)}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Dépenses</CardDescription>
            <CardTitle className="text-2xl text-red-600 tabular-nums dark:text-red-400">
              {page.expense > 0 && "−"}
              {formatMoney(page.expense, cur)}
            </CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader>
            <CardDescription>Solde de la sélection</CardDescription>
            <CardTitle
              className={cn(
                "text-2xl tabular-nums",
                page.income - page.expense < 0 && "text-destructive",
              )}
            >
              {formatMoney(page.income - page.expense, cur)}
            </CardTitle>
          </CardHeader>
        </Card>
      </div>

      {page.total === 0 ? (
        <EmptyState
          icon={Receipt}
          title={hasFilters ? "Aucun résultat" : "Aucune transaction"}
          description={
            hasFilters
              ? "Aucune transaction ne correspond à ces filtres."
              : "Ajoutez votre première dépense ou votre premier revenu."
          }
          action={!hasFilters && writable && addButton}
        />
      ) : (
        <div className="rounded-xl border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{sortLink("date", "Date")}</TableHead>
                <TableHead>Description</TableHead>
                <TableHead className="hidden md:table-cell">Catégorie</TableHead>
                <TableHead className="hidden lg:table-cell">Compte</TableHead>
                <TableHead className="text-right">{sortLink("amount", "Montant", true)}</TableHead>
                {writable && (
                  <TableHead className="w-10">
                    <span className="sr-only">Actions</span>
                  </TableHead>
                )}
              </TableRow>
            </TableHeader>
            <TableBody>
              {page.items.map((t) => {
                const transfer = t.type === "TRANSFER"
                return (
                  <TableRow key={t.id}>
                    <TableCell className="whitespace-nowrap">
                      {t.date.toLocaleDateString("fr-FR", { timeZone: "UTC" })}
                    </TableCell>
                    <TableCell>
                      <div className="grid gap-1">
                        <span className="flex items-center gap-1.5 font-medium">
                          {t.description}
                          {t.recurringRuleId && (
                            <Repeat
                              className="text-muted-foreground size-3.5 shrink-0"
                              aria-label="Générée par une récurrence"
                            />
                          )}
                        </span>
                        <span className="text-muted-foreground text-xs md:hidden">
                          {transfer ? "Virement" : (t.category?.name ?? "Sans catégorie")} ·{" "}
                          {t.account.name}
                        </span>
                        {t.tags.length > 0 && (
                          <span className="flex flex-wrap gap-1">
                            {t.tags.map((tag) => (
                              <Link key={tag} href={href({ tag, page: 1 })}>
                                <Badge variant="secondary" className="font-normal">
                                  #{tag}
                                </Badge>
                              </Link>
                            ))}
                          </span>
                        )}
                      </div>
                    </TableCell>
                    <TableCell className="hidden md:table-cell">
                      {transfer ? (
                        <Badge variant="outline" className="gap-1">
                          <ArrowLeftRight className="size-3" /> Virement
                        </Badge>
                      ) : t.category ? (
                        <span className="flex items-center gap-2">
                          <CategoryIcon name={t.category.icon} color={t.category.color} />{" "}
                          {t.category.name}
                        </span>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground hidden lg:table-cell">
                      {transfer ? `${t.account.name} → ${t.toAccount?.name}` : t.account.name}
                    </TableCell>
                    <TableCell
                      className={cn(
                        "text-right font-medium whitespace-nowrap tabular-nums",
                        t.type === "INCOME" && "text-emerald-600 dark:text-emerald-400",
                        t.type === "EXPENSE" && "text-red-600 dark:text-red-400",
                        transfer && "text-muted-foreground",
                      )}
                    >
                      {t.type === "INCOME" ? "+" : transfer ? "" : "−"}
                      {formatMoney(t.amount, cur)}
                    </TableCell>
                    {writable && (
                      <TableCell>
                        <RowActions
                          id={t.id}
                          label={t.description}
                          accounts={activeAccounts}
                          categories={categories}
                          editable={
                            transfer
                              ? null
                              : {
                                  id: t.id,
                                  type: t.type as "INCOME" | "EXPENSE",
                                  amount: t.amount.toString(),
                                  date: t.date.toISOString().slice(0, 10),
                                  description: t.description,
                                  accountId: t.accountId,
                                  categoryId: t.categoryId,
                                  note: t.note,
                                  tags: t.tags,
                                }
                          }
                        />
                      </TableCell>
                    )}
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
          <div className="flex items-center justify-between border-t px-4 py-3 text-sm">
            <span className="text-muted-foreground">
              {(f.page - 1) * PAGE_SIZE + 1}–{Math.min(f.page * PAGE_SIZE, page.total)} sur{" "}
              {page.total}
            </span>
            <div className="flex items-center gap-2">
              <span className="text-muted-foreground">
                Page {f.page} / {page.pages}
              </span>
              {f.page > 1 ? (
                <Link
                  href={href({ page: f.page - 1 })}
                  aria-label="Page précédente"
                  className={buttonVariants({ variant: "outline", size: "icon" })}
                >
                  <ChevronLeft className="size-4" />
                </Link>
              ) : (
                <Button variant="outline" size="icon" disabled aria-label="Page précédente">
                  <ChevronLeft className="size-4" />
                </Button>
              )}
              {f.page < page.pages ? (
                <Link
                  href={href({ page: f.page + 1 })}
                  aria-label="Page suivante"
                  className={buttonVariants({ variant: "outline", size: "icon" })}
                >
                  <ChevronRight className="size-4" />
                </Link>
              ) : (
                <Button variant="outline" size="icon" disabled aria-label="Page suivante">
                  <ChevronRight className="size-4" />
                </Button>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  )
}
