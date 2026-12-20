import type { Metadata } from "next"
import {
  ArrowLeftRight,
  Banknote,
  Landmark,
  Lock,
  PiggyBank,
  Plus,
  Users,
  Wallet,
} from "lucide-react"
import { EmptyState } from "@/components/empty-state"
import { PageHeader } from "@/components/page-header"
import { Button } from "@/components/ui/button"
import { AccountCard } from "@/features/accounts/components/account-card"
import { AccountGroup } from "@/features/accounts/components/account-group"
import { AccountDialog } from "@/features/accounts/components/account-dialog"
import { TransferDialog } from "@/features/accounts/components/transfer-dialog"
import { getAccountsWithBalances } from "@/features/accounts/queries"
import { canWrite } from "@/lib/permissions"
import { moneyNode } from "@/components/money"
import { cn } from "@/lib/utils"
import { requireMembership } from "@/server/auth"

export const metadata: Metadata = { title: "Comptes" }

export default async function AccountsPage() {
  const { user, membership, household, householdId } = await requireMembership()
  const writable = canWrite(membership.role)
  const accounts = await getAccountsWithBalances(householdId, user.id)
  const active = accounts.filter((a) => !a.isArchived)
  const archived = accounts.filter((a) => a.isArchived)
  const shared = active.filter((a) => a.isShared)
  const priv = active.filter((a) => !a.isShared)
  const sum = (types: string[], scope?: boolean) =>
    active
      .filter((a) => types.includes(a.type) && (scope === undefined || a.isShared === scope))
      .reduce((s, a) => s + a.balance.toNumber(), 0)
  const total = active.reduce((s, a) => s + a.balance.toNumber(), 0)
  const cur = household.currency
  const AVAILABLE = ["CHECKING", "CASH", "CREDIT_CARD"]
  const SAVINGS = ["SAVINGS", "INVESTMENT"]
  const available = sum(AVAILABLE)
  const savings = sum(SAVINGS)
  // part de chaque bloc dans les soldes positifs (une carte en négatif ne fausse pas la barre)
  const base = Math.max(available, 0) + Math.max(savings, 0)
  const pct = (v: number) => (base > 0 ? Math.round((Math.max(v, 0) / base) * 100) : 0)

  const card = (a: (typeof accounts)[number]) => (
    <AccountCard
      key={a.id}
      id={a.id}
      name={a.name}
      type={a.type}
      isShared={a.isShared}
      isArchived={a.isArchived}
      ownerName={a.owner?.name ?? null}
      balance={a.balance.toNumber()}
      currency={cur}
    />
  )

  return (
    <>
      <PageHeader
        title="Comptes"
        description="Vos comptes communs et personnels, avec leur solde en temps réel."
        actions={
          writable && (
            <>
              {active.length >= 2 && (
                <TransferDialog
                  accounts={active.map((a) => ({ id: a.id, name: a.name, color: a.color }))}
                  trigger={
                    <Button variant="outline">
                      <ArrowLeftRight className="size-4" /> Virement
                    </Button>
                  }
                />
              )}
              <AccountDialog
                trigger={
                  <Button>
                    <Plus className="size-4" /> Nouveau compte
                  </Button>
                }
              />
            </>
          )
        }
      />

      {active.length === 0 ? (
        <EmptyState
          icon={Landmark}
          title="Aucun compte pour l'instant"
          description="Ajoutez votre compte courant, votre livret ou vos espèces pour commencer le suivi."
          action={
            writable && (
              <AccountDialog
                trigger={
                  <Button>
                    <Plus className="size-4" /> Ajouter un compte
                  </Button>
                }
              />
            )
          }
        />
      ) : (
        <>
          <section
            aria-label="Résumé des soldes"
            className="from-primary/10 via-card to-card relative overflow-hidden rounded-2xl border bg-gradient-to-br p-5 sm:p-6"
          >
            <div className="bg-primary/10 pointer-events-none absolute -top-16 -right-16 size-56 rounded-full blur-3xl" />
            <div className="relative grid gap-6 lg:grid-cols-[1fr_1.2fr] lg:items-center">
              <div className="flex items-center gap-4">
                <span className="bg-primary text-primary-foreground flex size-14 shrink-0 items-center justify-center rounded-2xl shadow-sm">
                  <Wallet className="size-7" />
                </span>
                <div className="grid leading-tight">
                  <span className="text-muted-foreground text-sm">Solde total</span>
                  <span
                    className={cn(
                      "text-3xl font-semibold tracking-tight tabular-nums sm:text-4xl",
                      total < 0 && "text-destructive",
                    )}
                  >
                    {moneyNode(total, cur)}
                  </span>
                  <span className="text-muted-foreground mt-1 text-xs">
                    {active.length} compte{active.length > 1 ? "s" : ""} actif
                    {active.length > 1 ? "s" : ""}
                  </span>
                </div>
              </div>
              <div className="grid gap-3">
                <div
                  className="bg-muted flex h-3 overflow-hidden rounded-full"
                  role="img"
                  aria-label={`Répartition : ${pct(available)} % disponible, ${pct(savings)} % épargne`}
                >
                  <div
                    className="bg-sky-500 transition-all"
                    style={{ width: `${pct(available)}%` }}
                  />
                  <div
                    className="bg-violet-500 transition-all"
                    style={{ width: `${pct(savings)}%` }}
                  />
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  {[
                    {
                      label: "Disponible",
                      hint: "Courant, espèces, cartes",
                      value: available,
                      shared: sum(AVAILABLE, true),
                      private: sum(AVAILABLE, false),
                      icon: Banknote,
                      tone: "bg-sky-500/15 text-sky-600 dark:text-sky-400",
                    },
                    {
                      label: "Épargne et placements",
                      hint: "Livrets, investissements",
                      value: savings,
                      shared: sum(SAVINGS, true),
                      private: sum(SAVINGS, false),
                      icon: PiggyBank,
                      tone: "bg-violet-500/15 text-violet-600 dark:text-violet-400",
                    },
                  ].map((t) => (
                    <div
                      key={t.label}
                      className="bg-card/70 flex items-center gap-3 rounded-xl border p-3"
                    >
                      <span
                        className={cn(
                          "flex size-10 shrink-0 items-center justify-center rounded-lg",
                          t.tone,
                        )}
                      >
                        <t.icon className="size-5" />
                      </span>
                      <div className="grid min-w-0 leading-tight">
                        <span className="text-muted-foreground text-xs">{t.label}</span>
                        <span className="flex items-baseline gap-2">
                          <span className="truncate font-semibold tabular-nums">
                            {moneyNode(t.value, cur)}
                          </span>
                          <span className="bg-muted text-muted-foreground rounded-full px-1.5 py-0.5 text-[11px] leading-none tabular-nums">
                            {pct(t.value)} %
                          </span>
                        </span>
                        <span className="text-muted-foreground text-xs">{t.hint}</span>
                        <span className="text-muted-foreground mt-1 flex flex-wrap gap-x-3 text-xs">
                          <span className="flex items-center gap-1">
                            <Users className="size-3" /> Commun{" "}
                            <span className="text-foreground font-medium tabular-nums">
                              {moneyNode(t.shared, cur)}
                            </span>
                          </span>
                          <span className="flex items-center gap-1">
                            <Lock className="size-3" /> Privé{" "}
                            <span className="text-foreground font-medium tabular-nums">
                              {moneyNode(t.private, cur)}
                            </span>
                          </span>
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </section>
          {[
            { variant: "shared" as const, list: shared },
            { variant: "private" as const, list: priv },
          ]
            .filter((g) => g.list.length > 0)
            .map((g) => (
              <AccountGroup
                key={g.variant}
                variant={g.variant}
                currency={cur}
                accounts={g.list.map((a) => ({
                  id: a.id,
                  name: a.name,
                  type: a.type,
                  isShared: a.isShared,
                  isArchived: a.isArchived,
                  ownerName: a.owner?.name ?? null,
                  balance: a.balance.toNumber(),
                }))}
              />
            ))}
        </>
      )}

      {archived.length > 0 && (
        <section className="grid gap-3">
          <h2 className="text-muted-foreground text-sm font-medium">Comptes archivés</h2>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{archived.map(card)}</div>
        </section>
      )}
    </>
  )
}
