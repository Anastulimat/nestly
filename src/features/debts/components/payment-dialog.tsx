"use client"

import { useActionState, useState } from "react"
import { toast } from "@/lib/toast"
import { ActionForm } from "@/components/action-form"
import { Field, FormStatus } from "@/components/form-field"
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
import { addPaymentAction } from "../actions"

export type PaymentAccount = { id: string; name: string }

function PaymentForm({
  debtId,
  defaultAmount,
  accounts,
  onDone,
}: {
  debtId: string
  defaultAmount: string
  accounts: PaymentAccount[]
  onDone: () => void
}) {
  const [state, action, pending] = useActionState(async (prev: ActionState, fd: FormData) => {
    const r = await addPaymentAction(prev, fd)
    if (r?.success) {
      toast.success(r.success)
      onDone()
    }
    return r
  }, undefined)
  const today = new Date().toLocaleDateString("sv-SE")

  return (
    <ActionForm action={action} className="grid gap-4">
      <input type="hidden" name="debtId" value={debtId} />
      <div className="grid grid-cols-2 gap-3">
        <Field
          label="Montant (€)"
          name="amount"
          inputMode="decimal"
          defaultValue={defaultAmount}
          required
          state={state}
        />
        <Field label="Date" name="date" type="date" defaultValue={today} required state={state} />
      </div>
      <div className="grid gap-2">
        <Label htmlFor="accountId">Compte débité</Label>
        <SelectInput
          id="accountId"
          name="accountId"
          defaultValue="none"
          options={[
            { value: "none", label: "Aucun (ne pas créer de transaction)", muted: true },
            ...accounts.map((a) => ({ value: a.id, label: a.name })),
          ]}
        />
        <p className="text-muted-foreground text-xs">
          Avec un compte, une dépense « Remboursement » est ajoutée à vos transactions.
        </p>
      </div>
      <FormStatus state={state} />
      <Button type="submit" disabled={pending}>
        Enregistrer le remboursement
      </Button>
    </ActionForm>
  )
}

export function PaymentDialog({
  debtId,
  debtName,
  defaultAmount,
  accounts,
  trigger,
}: {
  debtId: string
  debtName: string
  defaultAmount: string
  accounts: PaymentAccount[]
  trigger: React.ReactElement
}) {
  const [open, setOpen] = useState(false)
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={trigger} />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Remboursement — {debtName}</DialogTitle>
          <DialogDescription>
            Nestly répartit le montant entre intérêts et capital. Un montant supérieur à la
            mensualité est un remboursement anticipé.
          </DialogDescription>
        </DialogHeader>
        <PaymentForm
          debtId={debtId}
          defaultAmount={defaultAmount}
          accounts={accounts}
          onDone={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  )
}
