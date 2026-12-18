"use client"

import { useActionState } from "react"
import { ActionForm } from "@/components/action-form"
import { Button } from "@/components/ui/button"
import { Field, FormStatus } from "@/components/form-field"
import { registerAction } from "../actions"

export function RegisterForm({
  invite,
  email,
  householdName,
}: {
  invite?: string
  email?: string
  householdName?: string
}) {
  const [state, action, pending] = useActionState(registerAction, undefined)
  return (
    <ActionForm action={action} className="grid gap-4">
      {invite && <input type="hidden" name="invite" value={invite} />}
      <Field label="Votre nom" name="name" autoComplete="name" required state={state} />
      <Field
        label="Adresse e-mail"
        name="email"
        type="email"
        autoComplete="email"
        required
        defaultValue={email}
        readOnly={!!email}
        state={state}
      />
      <Field
        label="Mot de passe"
        name="password"
        type="password"
        autoComplete="new-password"
        required
        minLength={10}
        state={state}
      />
      <p className="text-muted-foreground -mt-2 text-xs">
        10 caractères minimum, avec majuscule, minuscule et chiffre.
      </p>
      {!invite && (
        <Field
          label="Nom du foyer"
          name="householdName"
          placeholder="Famille Martin"
          required
          state={state}
        />
      )}
      {householdName && (
        <p className="text-sm">
          Vous rejoindrez le foyer <strong>{householdName}</strong>.
        </p>
      )}
      <FormStatus state={state} />
      <Button type="submit" disabled={pending}>
        {pending ? "Création…" : "Créer mon compte"}
      </Button>
    </ActionForm>
  )
}
