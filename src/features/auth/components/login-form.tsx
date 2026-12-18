"use client"

import { useActionState } from "react"
import { ActionForm } from "@/components/action-form"
import { Button } from "@/components/ui/button"
import { Field, FormStatus } from "@/components/form-field"
import { loginAction } from "../actions"

export function LoginForm({ next }: { next?: string }) {
  const [state, action, pending] = useActionState(loginAction, undefined)
  return (
    <ActionForm action={action} className="grid gap-4">
      <input type="hidden" name="next" value={next ?? ""} />
      <Field
        label="Adresse e-mail"
        name="email"
        type="email"
        autoComplete="email"
        required
        state={state}
      />
      <Field
        label="Mot de passe"
        name="password"
        type="password"
        autoComplete="current-password"
        required
        state={state}
      />
      <FormStatus state={state} />
      <Button type="submit" disabled={pending}>
        {pending ? "Connexion…" : "Se connecter"}
      </Button>
    </ActionForm>
  )
}
