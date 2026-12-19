import { z } from "zod"
import { normalize } from "./match"

export const ruleSchema = z.object({
  keyword: z
    .string()
    .trim()
    .max(40, "40 caractères maximum")
    .transform(normalize)
    .pipe(z.string().min(2, "Mot-clé trop court (2 caractères minimum)")),
  categoryId: z.string().min(1, "Catégorie requise"),
})
