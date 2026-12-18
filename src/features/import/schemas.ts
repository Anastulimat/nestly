import { z } from "zod"

export const importRowSchema = z.object({
  date: z.iso.date(),
  description: z.string().trim().min(1).max(120),
  // négatif = dépense ; arrondi au centime côté serveur
  amount: z
    .number()
    .finite()
    .refine((n) => Math.abs(n) >= 0.01 && Math.abs(n) < 1e11),
  category: z.string().trim().max(60).nullable(),
  selected: z.boolean(),
})

export const importSchema = z.object({
  accountId: z.string().min(1),
  rows: z.array(importRowSchema).min(1, "Aucune ligne").max(3000, "3000 lignes maximum"),
})
export type ImportInput = z.infer<typeof importSchema>
