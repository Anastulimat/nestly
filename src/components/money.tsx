import { formatMoney } from "@/lib/money"

type Amount = Parameters<typeof formatMoney>[0]

/**
 * Montant formaté dans un `<span class="money">` : le mode confidentialité (voir PrivacyToggle)
 * le floute en CSS. À utiliser dans le JSX ; `formatMoney` reste pour les chaînes (aria-label, toasts, PDF…).
 */
export function moneyNode(value: Amount, currency = "EUR") {
  return <span className="money">{formatMoney(value, currency)}</span>
}
