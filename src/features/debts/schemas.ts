import { z } from "zod"
import { moneyInput } from "@/lib/money"
import { DEBT_TYPE_KEYS } from "./constants"

/** Taux annuel en % : accepte « 3,2 » ou « 3.25 » (3 décimales max, 0–100). */
const percentInput = z
  .string()
  .trim()
  .transform((v) => v.replace(",", "."))
  .pipe(
    z
      .string()
      .regex(/^\d{1,3}(\.\d{1,3})?$/, "Taux invalide (3 décimales maximum)")
      .refine((v) => Number(v) <= 100, "Le taux ne peut pas dépasser 100 %"),
  )

export const debtSchema = z.object({
  name: z.string().trim().min(2, "Nom trop court").max(60, "60 caractères maximum"),
  type: z.enum(DEBT_TYPE_KEYS),
  lender: z
    .string()
    .trim()
    .max(60, "60 caractères maximum")
    .optional()
    .transform((v) => v || undefined),
  principal: moneyInput(),
  interestRate: percentInput,
  termMonths: z
    .string()
    .regex(/^\d{1,3}$/, "Durée invalide")
    .transform(Number)
    .pipe(z.number().int().min(1, "Au moins 1 mois").max(600, "600 mois maximum")),
  // vide = calculée à partir du capital, du taux et de la durée
  monthlyPayment: z
    .string()
    .optional()
    .transform((v) => v?.trim() || undefined)
    .pipe(moneyInput().optional()),
  startDate: z.iso.date("Date invalide"),
})

export const paymentSchema = z.object({
  debtId: z.string().min(1),
  amount: moneyInput(),
  date: z.iso.date("Date invalide"),
  // « none » = ne pas créer de transaction
  accountId: z
    .string()
    .optional()
    .transform((v) => (!v || v === "none" ? undefined : v)),
})
