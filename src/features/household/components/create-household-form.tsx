"use client"

import { useActionState } from "react"
import { ActionForm } from "@/components/action-form"
import { Button } from "@/components/ui/button"
import { Field, FormStatus } from "@/components/form-field"
import { createHouseholdAction } from "@/features/auth/actions"

export function CreateHouseholdForm() {
  const [state, action, pending] = useActionState(createHouseholdAction, undefined)
  return (
    <ActionForm action={action} className="grid gap-4">
      <Field label="Nom du foyer" name="name" placeholder="Famille Martin" required state={state} />
      <FormStatus state={state} />
      <Button type="submit" disabled={pending}>
        Créer le foyer
      </Button>
    </ActionForm>
  )
}
