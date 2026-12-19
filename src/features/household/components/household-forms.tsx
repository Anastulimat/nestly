"use client"

import { useActionState } from "react"
import { ActionForm } from "@/components/action-form"
import { Button } from "@/components/ui/button"
import { Field, FormStatus } from "@/components/form-field"
import { Label } from "@/components/ui/label"
import { SelectInput } from "@/components/select-input"
import { ROLE_LABELS } from "@/lib/permissions"
import { createInvitationAction, renameHouseholdAction } from "../actions"

export function RenameForm({ name }: { name: string }) {
  const [state, action, pending] = useActionState(renameHouseholdAction, undefined)
  return (
    <ActionForm action={action} className="grid gap-4 md:max-w-md">
      <Field label="Nom du foyer" name="name" defaultValue={name} required state={state} />
      <FormStatus state={state} />
      <Button type="submit" disabled={pending} className="w-fit">
        Renommer
      </Button>
    </ActionForm>
  )
}

export function InviteForm() {
  const [state, action, pending] = useActionState(createInvitationAction, undefined)
  return (
    <ActionForm action={action} className="grid gap-4">
      <div className="grid items-start gap-4 md:grid-cols-2">
        <Field label="E-mail de la personne" name="email" type="email" required state={state} />
        <div className="grid gap-2">
          <Label htmlFor="role">Rôle</Label>
          <SelectInput
            id="role"
            name="role"
            defaultValue="MEMBER"
            options={(["MEMBER", "CHILD", "ADMIN"] as const).map((r) => ({
              value: r,
              label: ROLE_LABELS[r],
            }))}
          />
        </div>
      </div>
      <FormStatus state={state} />
      {state?.link && (
        <input
          readOnly
          value={state.link}
          onFocus={(e) => e.currentTarget.select()}
          className="border-input bg-muted rounded-md border px-3 py-2 font-mono text-xs"
          aria-label="Lien d'invitation"
        />
      )}
      <Button type="submit" disabled={pending} className="w-fit">
        Créer une invitation
      </Button>
    </ActionForm>
  )
}
