"use client"

import { useActionState, useState } from "react"
import { toast } from "@/lib/toast"
import { ActionForm } from "@/components/action-form"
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
import { Field, FormStatus } from "@/components/form-field"
import { ColorDot, SelectInput } from "@/components/select-input"
import type { ActionState } from "@/lib/action"
import { transferAction } from "../actions"

type Option = { id: string; name: string; color?: string | null }

function TransferForm({
  accounts,
  fromId,
  onDone,
}: {
  accounts: Option[]
  fromId?: string
  onDone: () => void
}) {
  const [state, action, pending] = useActionState(async (prev: ActionState, fd: FormData) => {
    const r = await transferAction(prev, fd)
    if (r?.success) {
      toast.success(r.success)
      onDone()
    }
    return r
  }, undefined)
  const today = new Date().toLocaleDateString("sv-SE")
  const err = (n: string) => state?.fieldErrors?.[n]?.[0]

  return (
    <ActionForm action={action} className="grid gap-4">
      {(["fromId", "toId"] as const).map((n) => (
        <div key={n} className="grid gap-2">
          <Label htmlFor={n}>{n === "fromId" ? "Depuis" : "Vers"}</Label>
          <SelectInput
            id={n}
            name={n}
            defaultValue={n === "fromId" ? (fromId ?? "") : ""}
            placeholder="Choisir un compte…"
            invalid={!!err(n)}
            options={accounts.map((a) => ({
              value: a.id,
              label: a.name,
              icon: <ColorDot color={a.color} />,
            }))}
          />
          {err(n) && <p className="text-destructive text-sm">{err(n)}</p>}
        </div>
      ))}
      <div className="grid grid-cols-2 gap-3">
        <Field
          label="Montant (€)"
          name="amount"
          inputMode="decimal"
          placeholder="0,00"
          required
          state={state}
        />
        <Field label="Date" name="date" type="date" defaultValue={today} required state={state} />
      </div>
      <Field label="Description (facultatif)" name="description" state={state} />
      <FormStatus state={state} />
      <Button type="submit" disabled={pending}>
        Effectuer le virement
      </Button>
    </ActionForm>
  )
}

export function TransferDialog({
  accounts,
  fromId,
  trigger,
}: {
  accounts: Option[]
  fromId?: string
  trigger: React.ReactElement
}) {
  const [open, setOpen] = useState(false)
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={trigger} />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Virement entre comptes</DialogTitle>
          <DialogDescription>
            Déplace de l&apos;argent d&apos;un compte à l&apos;autre sans compter de dépense.
          </DialogDescription>
        </DialogHeader>
        <TransferForm accounts={accounts} fromId={fromId} onDone={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  )
}
