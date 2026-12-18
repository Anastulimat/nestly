"use client"

import { useActionState, useState } from "react"
import { toast } from "@/lib/toast"
import { ActionForm } from "@/components/action-form"
import { Field, FormStatus } from "@/components/form-field"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog"
import type { ActionState } from "@/lib/action"
import { cn } from "@/lib/utils"
import { addContributionAction } from "../actions"

function ContributionForm({ goalId, onDone }: { goalId: string; onDone: () => void }) {
  const [state, action, pending] = useActionState(async (prev: ActionState, fd: FormData) => {
    const r = await addContributionAction(prev, fd)
    if (r?.success) {
      toast.success(r.success)
      onDone()
    }
    return r
  }, undefined)
  const [kind, setKind] = useState<"add" | "withdraw">("add")
  const today = new Date().toLocaleDateString("sv-SE")

  return (
    <ActionForm action={action} className="grid gap-4">
      <input type="hidden" name="goalId" value={goalId} />
      <fieldset className="grid gap-2">
        <legend className="sr-only">Type de mouvement</legend>
        <div className="bg-muted grid grid-cols-2 gap-1 rounded-lg p-1">
          {(
            [
              ["add", "Versement"],
              ["withdraw", "Retrait"],
            ] as const
          ).map(([v, label]) => (
            <label
              key={v}
              className={cn(
                "cursor-pointer rounded-md py-1.5 text-center text-sm font-medium",
                kind === v ? "bg-background shadow-sm" : "text-muted-foreground",
              )}
            >
              <input
                type="radio"
                name="kind"
                value={v}
                checked={kind === v}
                onChange={() => setKind(v)}
                className="sr-only"
              />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="grid grid-cols-2 gap-3">
        <Field
          label="Montant (€)"
          name="amount"
          inputMode="decimal"
          placeholder="100"
          required
          state={state}
        />
        <Field label="Date" name="date" type="date" defaultValue={today} required state={state} />
      </div>
      <Field label="Note (facultatif)" name="note" maxLength={120} state={state} />
      <FormStatus state={state} />
      <Button type="submit" disabled={pending}>
        {kind === "add" ? "Ajouter le versement" : "Enregistrer le retrait"}
      </Button>
    </ActionForm>
  )
}

export function ContributionDialog({
  goalId,
  goalName,
  trigger,
}: {
  goalId: string
  goalName: string
  trigger: React.ReactElement
}) {
  const [open, setOpen] = useState(false)
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={trigger} />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{goalName}</DialogTitle>
          <DialogDescription>
            Ajoutez de l&apos;argent à cet objectif, ou retirez-en.
          </DialogDescription>
        </DialogHeader>
        <ContributionForm goalId={goalId} onDone={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  )
}
