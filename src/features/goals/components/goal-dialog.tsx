"use client"

import { useActionState, useState } from "react"
import { toast } from "@/lib/toast"
import { ActionForm } from "@/components/action-form"
import { Field, FormStatus } from "@/components/form-field"
import { IconColorPicker } from "@/components/icon-color-picker"
import { SelectInput } from "@/components/select-input"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import type { ActionState } from "@/lib/action"
import { createGoalAction, updateGoalAction } from "../actions"

export type EditableGoal = {
  id: string
  name: string
  targetAmount: string
  targetDate: string | null
  icon: string | null
  color: string | null
  accountId: string | null
}

export type GoalAccount = { id: string; name: string }

function GoalForm({
  goal,
  accounts,
  onDone,
}: {
  goal?: EditableGoal
  accounts: GoalAccount[]
  onDone: () => void
}) {
  const [state, action, pending] = useActionState(async (prev: ActionState, fd: FormData) => {
    const r = goal ? await updateGoalAction(goal.id, prev, fd) : await createGoalAction(prev, fd)
    if (r?.success) {
      toast.success(r.success)
      onDone()
    }
    return r
  }, undefined)

  return (
    <ActionForm action={action} className="grid gap-4">
      <Field
        label="Nom de l'objectif"
        name="name"
        defaultValue={goal?.name}
        placeholder="Vacances d'été"
        required
        state={state}
      />
      <div className="grid grid-cols-2 gap-3">
        <Field
          label="Montant cible (€)"
          name="targetAmount"
          inputMode="decimal"
          defaultValue={goal?.targetAmount}
          placeholder="3000"
          required
          state={state}
        />
        <Field
          label="Échéance (facultatif)"
          name="targetDate"
          type="date"
          defaultValue={goal?.targetDate ?? ""}
          state={state}
        />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="accountId">Compte d&apos;épargne associé (facultatif)</Label>
        <SelectInput
          id="accountId"
          name="accountId"
          defaultValue={goal?.accountId ?? "none"}
          options={[
            { value: "none", label: "Aucun compte", muted: true },
            ...accounts.map((a) => ({ value: a.id, label: a.name })),
          ]}
        />
        <p className="text-muted-foreground text-xs">
          Informatif : seuls les comptes communs sont proposés.
        </p>
      </div>
      <IconColorPicker
        defaultIcon={goal?.icon ?? "piggy-bank"}
        defaultColor={goal?.color ?? undefined}
      />
      <FormStatus state={state} />
      <Button type="submit" disabled={pending}>
        {goal ? "Enregistrer" : "Créer l'objectif"}
      </Button>
    </ActionForm>
  )
}

export function GoalDialog({
  goal,
  accounts,
  trigger,
}: {
  goal?: EditableGoal
  accounts: GoalAccount[]
  trigger: React.ReactElement
}) {
  const [open, setOpen] = useState(false)
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={trigger} />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{goal ? "Modifier l'objectif" : "Nouvel objectif d'épargne"}</DialogTitle>
          <DialogDescription>
            Avec une échéance, Nestly calcule le versement mensuel nécessaire.
          </DialogDescription>
        </DialogHeader>
        <GoalForm goal={goal} accounts={accounts} onDone={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  )
}
