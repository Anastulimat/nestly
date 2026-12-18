import { z } from "zod"
import { moneyInput } from "@/lib/money"

export const accountSchema = z.object({
  name: z.string().trim().min(2, "Nom trop court").max(60, "60 caractères maximum"),
  type: z.enum(["CHECKING", "SAVINGS", "CASH", "CREDIT_CARD", "INVESTMENT"]),
  initialBalance: moneyInput({ allowNegative: true, allowZero: true }),
  visibility: z.enum(["shared", "private"]),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Couleur invalide"),
})

export const transferSchema = z
  .object({
    fromId: z.string().min(1, "Compte source requis"),
    toId: z.string().min(1, "Compte destination requis"),
    amount: moneyInput(),
    date: z.iso.date("Date invalide"),
    description: z.string().trim().max(120).optional(),
  })
  .refine((v) => v.fromId !== v.toId, {
    path: ["toId"],
    message: "Choisissez deux comptes différents",
  })
