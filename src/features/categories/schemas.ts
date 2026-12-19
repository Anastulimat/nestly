import { z } from "zod"
import { iconSchema } from "@/lib/icon-value"

export const categorySchema = z.object({
  name: z.string().trim().min(2, "Nom trop court").max(40, "40 caractères maximum"),
  type: z.enum(["EXPENSE", "INCOME"]),
  icon: iconSchema,
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Couleur invalide"),
})

// le type d'une catégorie existante ne change pas
export const categoryUpdateSchema = categorySchema.omit({ type: true })
