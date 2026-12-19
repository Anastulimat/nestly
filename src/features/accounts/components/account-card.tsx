import Link from "next/link"
import { ChevronRight } from "lucide-react"
import { moneyNode } from "@/components/money"
import { cn } from "@/lib/utils"
import { ACCOUNT_TYPES } from "../constants"
import type { AccountType } from "@/generated/prisma/client"

type Props = {
  id: string
  name: string
  type: AccountType
  color: string | null
  isShared: boolean
  isArchived: boolean
  ownerName: string | null
  balance: number
  currency: string
}

export function AccountCard({
  id,
  name,
  type,
  color,
  isShared,
  isArchived,
  ownerName,
  balance,
  currency,
}: Props) {
  const T = ACCOUNT_TYPES[type]
  const tint = color ?? "#0d9488"
  return (
    <Link
      href={`/accounts/${id}`}
      className={cn(
        "bg-card hover:border-primary/40 focus-visible:ring-ring group flex flex-col gap-4 rounded-xl border p-4 shadow-xs transition outline-none hover:shadow-sm focus-visible:ring-2",
        isArchived && "opacity-60",
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <span
            className="flex size-10 items-center justify-center rounded-lg"
            style={{ backgroundColor: `${tint}22`, color: tint }}
          >
            <T.icon className="size-5" />
          </span>
          <div className="grid leading-tight">
            <span className="font-medium">{name}</span>
            <span className="text-muted-foreground text-xs">{T.label}</span>
          </div>
        </div>
      </div>
      <div className="flex items-end justify-between">
        <span
          className={cn(
            "text-2xl font-semibold tracking-tight tabular-nums",
            balance < 0 && "text-destructive",
          )}
        >
          {moneyNode(balance, currency)}
        </span>
        {isShared && ownerName ? (
          <span className="text-muted-foreground text-xs">Créé par {ownerName}</span>
        ) : (
          <ChevronRight className="text-muted-foreground group-hover:text-foreground size-4 transition-colors" />
        )}
      </div>
    </Link>
  )
}
