import { Banknote, CreditCard, Landmark, LineChart, PiggyBank, type LucideIcon } from "lucide-react"
import type { AccountType } from "@/generated/prisma/client"

export const ACCOUNT_TYPES: Record<AccountType, { label: string; icon: LucideIcon }> = {
  CHECKING: { label: "Compte courant", icon: Landmark },
  SAVINGS: { label: "Épargne", icon: PiggyBank },
  CASH: { label: "Espèces", icon: Banknote },
  CREDIT_CARD: { label: "Carte de crédit", icon: CreditCard },
  INVESTMENT: { label: "Investissement", icon: LineChart },
}
