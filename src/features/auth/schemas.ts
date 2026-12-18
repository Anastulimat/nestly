import { z } from "zod"

const email = z.string().trim().toLowerCase().max(254).pipe(z.email("Adresse e-mail invalide"))

export const passwordSchema = z
  .string()
  .min(10, "10 caractères minimum")
  .max(128, "128 caractères maximum")
  .refine(
    (v) => /[a-z]/.test(v) && /[A-Z]/.test(v) && /\d/.test(v),
    "Utilisez majuscule, minuscule et chiffre",
  )

export const loginSchema = z.object({
  email,
  password: z.string().min(1, "Mot de passe requis").max(128),
})

export const registerSchema = z.object({
  name: z.string().trim().min(2, "Nom trop court").max(60),
  email,
  password: passwordSchema,
  householdName: z.string().trim().min(2, "Nom du foyer trop court").max(60).optional(),
})

export const profileSchema = z.object({ name: z.string().trim().min(2, "Nom trop court").max(60) })

export const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, "Mot de passe actuel requis").max(128),
  newPassword: passwordSchema,
})

export const householdSchema = z.object({
  name: z.string().trim().min(2, "Nom trop court").max(60),
})
