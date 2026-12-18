import { z } from "zod"

export type ActionState =
  | {
      error?: string
      success?: string
      link?: string
      fieldErrors?: Record<string, string[] | undefined>
    }
  | undefined

export const zodErrors = (e: z.ZodError): ActionState => ({
  error: "Veuillez corriger les champs en erreur.",
  fieldErrors: z.flattenError(e).fieldErrors,
})

/** N'autorise que les chemins internes (anti open-redirect). */
export function safeNext(next: unknown, fallback = "/dashboard") {
  return typeof next === "string" &&
    next.startsWith("/") &&
    !next.startsWith("//") &&
    !next.startsWith("/\\")
    ? next
    : fallback
}
