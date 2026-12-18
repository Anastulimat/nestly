import { z } from "zod"
import { moneyInput } from "@/lib/money"
import { FREQUENCY_KEYS } from "./schedule"

/** Champ de formulaire facultatif : vide ou « none » = absent. */
const optionalId = z
  .string()
  .optional()
  .transform((v) => (!v || v === "none" ? undefined : v))

export const ruleSchema = z
  .object({
    type: z.enum(["EXPENSE", "INCOME", "TRANSFER"]),
    amount: moneyInput(),
    description: z.string().trim().min(1, "Description requise").max(120, "120 caractères maximum"),
    frequency: z.enum(FREQUENCY_KEYS),
    startDate: z.iso.date("Date invalide"),
    endDate: z
      .string()
      .optional()
      .transform((v) => v || undefined)
      .pipe(z.iso.date("Date invalide").optional()),
    accountId: z.string().min(1, "Compte requis"),
    toAccountId: optionalId,
    categoryId: optionalId,
  })
  .superRefine((v, ctx) => {
    if (v.type === "TRANSFER") {
      if (!v.toAccountId)
        ctx.addIssue({
          code: "custom",
          path: ["toAccountId"],
          message: "Compte destination requis",
        })
      else if (v.toAccountId === v.accountId)
        ctx.addIssue({
          code: "custom",
          path: ["toAccountId"],
          message: "Choisissez deux comptes différents",
        })
    }
    if (v.endDate && v.endDate < v.startDate)
      ctx.addIssue({
        code: "custom",
        path: ["endDate"],
        message: "La fin doit suivre le début",
      })
  })
