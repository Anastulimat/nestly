import { z } from "zod"
import { moneyInput } from "@/lib/money"

const tags = z
  .string()
  .optional()
  .transform((v) => [
    ...new Set(
      (v ?? "")
        .split(/[,;]/)
        .map((t) => t.trim().toLowerCase().replace(/^#/, ""))
        .filter(Boolean),
    ),
  ])
  .pipe(
    z.array(z.string().max(30, "Étiquette trop longue (30 max)")).max(10, "10 étiquettes maximum"),
  )

export const transactionSchema = z.object({
  type: z.enum(["EXPENSE", "INCOME"]),
  amount: moneyInput(),
  date: z.iso.date("Date invalide"),
  description: z.string().trim().min(1, "Description requise").max(120, "120 caractères maximum"),
  accountId: z.string().min(1, "Compte requis"),
  categoryId: z
    .string()
    .optional()
    .transform((v) => v || undefined),
  note: z
    .string()
    .trim()
    .max(500, "500 caractères maximum")
    .optional()
    .transform((v) => v || undefined),
  tags,
})

export const filtersSchema = z.object({
  q: z.string().trim().max(100).optional(),
  account: z.string().optional(),
  category: z.string().optional(),
  type: z.enum(["INCOME", "EXPENSE", "TRANSFER"]).optional(),
  member: z.string().optional(),
  tag: z.string().trim().toLowerCase().max(30).optional(),
  from: z.iso.date().optional(),
  to: z.iso.date().optional(),
  sort: z.enum(["date", "amount"]).default("date"),
  dir: z.enum(["asc", "desc"]).default("desc"),
  /** affichage : regroupé par jour (défaut) ou liste simple ; sans effet quand le tri est par montant */
  group: z.enum(["day", "none"]).default("day"),
  page: z.coerce.number().int().min(1).max(100000).default(1),
})
export type Filters = z.infer<typeof filtersSchema>
