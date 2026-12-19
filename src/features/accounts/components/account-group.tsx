import { Lock, Users } from "lucide-react"
import { moneyNode } from "@/components/money"
import { ACCOUNT_TYPES } from "../constants"
import { AccountCard } from "./account-card"
import type { AccountType } from "@/generated/prisma/client"

export type GroupAccount = {
  id: string
  name: string
  type: AccountType
  isShared: boolean
  isArchived: boolean
  ownerName: string | null
  balance: number
}

const GROUPS = {
  shared: {
    title: "Comptes communs",
    hint: "Visibles par tous les membres du foyer",
    icon: Users,
  },
  private: { title: "Mes comptes privés", hint: "Visibles par vous seul", icon: Lock },
} as const

const sum = (list: GroupAccount[]) => list.reduce((t, a) => t + a.balance, 0)

/** Groupe de comptes (communs ou privés), découpé en sections par type avec leur sous-total. */
export function AccountGroup({
  variant,
  accounts,
  currency,
}: {
  variant: keyof typeof GROUPS
  accounts: GroupAccount[]
  currency: string
}) {
  const g = GROUPS[variant]
  // seulement les types présents, dans l'ordre habituel
  const sections = (Object.keys(ACCOUNT_TYPES) as AccountType[])
    .map((type) => ({ type, list: accounts.filter((a) => a.type === type) }))
    .filter((s) => s.list.length > 0)

  return (
    <section className="grid gap-5" aria-labelledby={`h-${variant}`}>
      <div className="flex flex-wrap items-end justify-between gap-2 border-b pb-2">
        <div className="flex items-center gap-2">
          <span className="bg-muted text-muted-foreground flex size-8 items-center justify-center rounded-lg">
            <g.icon className="size-4" />
          </span>
          <div className="grid leading-tight">
            <h2 id={`h-${variant}`} className="font-medium">
              {g.title}
            </h2>
            <p className="text-muted-foreground text-xs">{g.hint}</p>
          </div>
        </div>
        <p className="text-sm">
          <span className="text-muted-foreground">Sous-total </span>
          <span className="font-semibold tabular-nums">{moneyNode(sum(accounts), currency)}</span>
        </p>
      </div>

      {sections.map(({ type, list }) => {
        const T = ACCOUNT_TYPES[type]
        return (
          <div key={type} className="grid gap-3" role="group" aria-label={T.plural}>
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-muted-foreground flex items-center gap-2 text-sm font-medium">
                <T.icon className="size-4" />
                {T.plural}
                <span className="bg-muted rounded-full px-1.5 text-[11px] leading-5 tabular-nums">
                  {list.length}
                </span>
              </h3>
              {sections.length > 1 && (
                <span className="text-muted-foreground text-sm tabular-nums">
                  {moneyNode(sum(list), currency)}
                </span>
              )}
            </div>
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {list.map((a) => (
                <AccountCard
                  key={a.id}
                  id={a.id}
                  name={a.name}
                  type={a.type}
                  isShared={a.isShared}
                  isArchived={a.isArchived}
                  ownerName={a.ownerName}
                  balance={a.balance}
                  currency={currency}
                />
              ))}
            </div>
          </div>
        )
      })}
    </section>
  )
}
