import type { AccountType } from "@/generated/prisma/client"

/**
 * Couleur d'un compte : elle est déterminée par son type (pas de choix manuel).
 * Si vous modifiez ces valeurs, ajoutez une migration qui met à jour la colonne `accounts.color`.
 */
export const ACCOUNT_TYPE_COLORS: Record<AccountType, string> = {
  CHECKING: "#0ea5e9", // bleu ciel
  SAVINGS: "#8b5cf6", // violet
  CASH: "#f59e0b", // ambre
  CREDIT_CARD: "#ef4444", // rouge
  INVESTMENT: "#10b981", // émeraude
}
