import { z } from "zod"
import { CATEGORY_ICONS } from "@/lib/category-icons"

export const categorySchema = z.object({
  name: z.string().trim().min(2, "Nom trop court").max(40, "40 caractères maximum"),
  type: z.enum(["EXPENSE", "INCOME"]),
  icon: z.enum(Object.keys(CATEGORY_ICONS) as [string, ...string[]]),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Couleur invalide"),
})

// le type d'une catégorie existante ne change pas
export const categoryUpdateSchema = categorySchema.omit({ type: true })
