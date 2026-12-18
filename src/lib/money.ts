import { z } from "zod"

type Numeric = number | string | { toNumber(): number }

const toNumber = (v: Numeric) => (typeof v === "object" ? v.toNumber() : Number(v))

export function formatMoney(value: Numeric, currency = "EUR") {
  return new Intl.NumberFormat("fr-FR", { style: "currency", currency }).format(toNumber(value))
}

/** Montant saisi par l'utilisateur : accepte « 12,50 », « 1 200.5 » ; 2 décimales max. */
export const moneyInput = (opts: { allowNegative?: boolean; allowZero?: boolean } = {}) =>
  z
    .string()
    .trim()
    .transform((v) => v.replace(/[\s ]/g, "").replace(",", "."))
    .pipe(
      z
        .string()
        .regex(/^-?\d{1,12}(\.\d{1,2})?$/, "Montant invalide (2 décimales maximum)")
        .refine((v) => opts.allowNegative || !v.startsWith("-"), "Le montant doit être positif")
        .refine((v) => opts.allowZero || Number(v) !== 0, "Le montant doit être supérieur à 0"),
    )
