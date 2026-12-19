import { Banknote, CreditCard, Landmark, LineChart, PiggyBank, type LucideIcon } from "lucide-react"
import type { AccountType } from "@/generated/prisma/client"
import { ACCOUNT_TYPE_COLORS } from "./colors"

export const ACCOUNT_TYPES: Record<
  AccountType,
  { label: string; plural: string; icon: LucideIcon; color: string }
> = {
  CHECKING: {
    label: "Compte courant",
    plural: "Comptes courants",
    icon: Landmark,
    color: ACCOUNT_TYPE_COLORS.CHECKING,
  },
  SAVINGS: {
    label: "Épargne",
    plural: "Épargne",
    icon: PiggyBank,
    color: ACCOUNT_TYPE_COLORS.SAVINGS,
  },
  CASH: { label: "Espèces", plural: "Espèces", icon: Banknote, color: ACCOUNT_TYPE_COLORS.CASH },
  CREDIT_CARD: {
    label: "Carte de crédit",
    plural: "Cartes de crédit",
    icon: CreditCard,
    color: ACCOUNT_TYPE_COLORS.CREDIT_CARD,
  },
  INVESTMENT: {
    label: "Investissement",
    plural: "Investissements",
    icon: LineChart,
    color: ACCOUNT_TYPE_COLORS.INVESTMENT,
  },
}
