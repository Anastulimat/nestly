"use client"

import { useActionState } from "react"
import { ActionForm } from "@/components/action-form"
import { Button } from "@/components/ui/button"
import { Field, FormStatus } from "@/components/form-field"
import { changePasswordAction, updateProfileAction } from "../actions"

export function ProfileForm({ name }: { name: string }) {
  const [state, action, pending] = useActionState(updateProfileAction, undefined)
  return (
    <ActionForm action={action} className="grid max-w-sm gap-4">
      <Field label="Nom affiché" name="name" defaultValue={name} required state={state} />
      <FormStatus state={state} />
      <Button type="submit" disabled={pending} className="w-fit">
        Enregistrer
      </Button>
    </ActionForm>
  )
}

export function PasswordForm() {
  const [state, action, pending] = useActionState(changePasswordAction, undefined)
  return (
    <ActionForm
      action={action}
      key={state?.success ? "ok" : "form"}
      className="grid max-w-sm gap-4"
    >
      <Field
        label="Mot de passe actuel"
        name="currentPassword"
        type="password"
        autoComplete="current-password"
        required
        state={state}
      />
      <Field
        label="Nouveau mot de passe"
        name="newPassword"
        type="password"
        autoComplete="new-password"
        required
        minLength={10}
        state={state}
      />
      <FormStatus state={state} />
      <Button type="submit" disabled={pending} className="w-fit">
        Changer le mot de passe
      </Button>
    </ActionForm>
  )
}
