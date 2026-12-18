import { z } from "zod"
import { moneyInput } from "@/lib/money"
import { parseMonthKey } from "./month"

export const monthSchema = z
  .string()
  .refine((v) => parseMonthKey(v) !== null, "Mois invalide")
  .transform((v) => parseMonthKey(v)!)

export const budgetSchema = z.object({
  categoryId: z.string().min(1, "Catégorie requise"),
  month: monthSchema,
  amount: moneyInput(),
  // case à cocher : absente du formulaire si décochée
  rollover: z
    .string()
    .optional()
    .transform((v) => v === "on"),
})
