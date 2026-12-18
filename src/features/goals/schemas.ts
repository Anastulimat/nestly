import { z } from "zod"
import { CATEGORY_ICONS } from "@/lib/category-icons"
import { moneyInput } from "@/lib/money"

export const goalSchema = z.object({
  name: z.string().trim().min(2, "Nom trop court").max(60, "60 caractères maximum"),
  targetAmount: moneyInput(),
  // champ vide = pas d'échéance
  targetDate: z
    .string()
    .optional()
    .transform((v) => v || undefined)
    .pipe(z.iso.date("Date invalide").optional()),
  icon: z.enum(Object.keys(CATEGORY_ICONS) as [string, ...string[]]),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Couleur invalide"),
  // « none » = aucun compte lié
  accountId: z
    .string()
    .optional()
    .transform((v) => (!v || v === "none" ? undefined : v)),
})

export const contributionSchema = z.object({
  goalId: z.string().min(1),
  kind: z.enum(["add", "withdraw"]),
  amount: moneyInput(),
  date: z.iso.date("Date invalide"),
  note: z
    .string()
    .trim()
    .max(120, "120 caractères maximum")
    .optional()
    .transform((v) => v || undefined),
})
