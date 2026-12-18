import {
  Car,
  CreditCard,
  GraduationCap,
  HandCoins,
  Home,
  Landmark,
  ShoppingBag,
  type LucideIcon,
} from "lucide-react"
import type { DebtType } from "@/generated/prisma/client"

export const DEBT_TYPES: Record<DebtType, { label: string; icon: LucideIcon }> = {
  MORTGAGE: { label: "Prêt immobilier", icon: Home },
  CAR_LOAN: { label: "Prêt auto", icon: Car },
  CONSUMER_LOAN: { label: "Crédit à la consommation", icon: ShoppingBag },
  STUDENT_LOAN: { label: "Prêt étudiant", icon: GraduationCap },
  CREDIT_CARD: { label: "Carte de crédit", icon: CreditCard },
  PERSONAL: { label: "Prêt entre particuliers", icon: HandCoins },
  OTHER: { label: "Autre", icon: Landmark },
}

export const DEBT_TYPE_KEYS = Object.keys(DEBT_TYPES) as [DebtType, ...DebtType[]]
