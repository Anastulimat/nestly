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
import { createDebtAction, updateDebtAction } from "../actions"
import { DEBT_TYPES } from "../constants"

export type EditableDebt = {
  id: string
  name: string
  type: keyof typeof DEBT_TYPES
  lender: string | null
  principal: string
  interestRate: string
  termMonths: string
  monthlyPayment: string
  startDate: string
}

function DebtForm({ debt, onDone }: { debt?: EditableDebt; onDone: () => void }) {
  const [state, action, pending] = useActionState(async (prev: ActionState, fd: FormData) => {
    const r = debt ? await updateDebtAction(debt.id, prev, fd) : await createDebtAction(prev, fd)
    if (r?.success) {
      toast.success(r.success)
      onDone()
    }
    return r
  }, undefined)

  return (
    <ActionForm action={action} className="grid gap-4">
      <Field
        label="Nom du crédit"
        name="name"
        defaultValue={debt?.name}
        placeholder="Prêt immobilier"
        required
        state={state}
      />
      <div className="grid grid-cols-2 gap-3">
        <div className="grid gap-2">
          <Label htmlFor="type">Type</Label>
          <SelectInput
            id="type"
            name="type"
            defaultValue={debt?.type ?? "MORTGAGE"}
            options={Object.entries(DEBT_TYPES).map(([k, v]) => ({
              value: k,
              label: v.label,
              icon: <v.icon className="text-muted-foreground size-4" />,
            }))}
          />
        </div>
        <Field
          label="Prêteur (facultatif)"
          name="lender"
          defaultValue={debt?.lender ?? ""}
          state={state}
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field
          label="Capital emprunté (€)"
          name="principal"
          inputMode="decimal"
          defaultValue={debt?.principal}
          placeholder="180000"
          required
          state={state}
        />
        <Field
          label="Taux annuel (%)"
          name="interestRate"
          inputMode="decimal"
          defaultValue={debt?.interestRate}
          placeholder="3,2"
          required
          state={state}
        />
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field
          label="Durée (mois)"
          name="termMonths"
          inputMode="numeric"
          defaultValue={debt?.termMonths}
          placeholder="240"
          required
          state={state}
        />
        <Field
          label="Date de début"
          name="startDate"
          type="date"
          defaultValue={debt?.startDate}
          required
          state={state}
        />
      </div>
      <Field
        label="Mensualité (€)"
        name="monthlyPayment"
        inputMode="decimal"
        defaultValue={debt?.monthlyPayment}
        placeholder="Laisser vide pour la calculer"
        state={state}
      />
      <FormStatus state={state} />
      <Button type="submit" disabled={pending}>
        {debt ? "Enregistrer" : "Créer le crédit"}
      </Button>
    </ActionForm>
  )
}

export function DebtDialog({
  debt,
  trigger,
}: {
  debt?: EditableDebt
  trigger: React.ReactElement
}) {
  const [open, setOpen] = useState(false)
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={trigger} />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{debt ? "Modifier le crédit" : "Nouveau crédit"}</DialogTitle>
          <DialogDescription>
            {debt
              ? "Les remboursements déjà enregistrés sont recalculés (capital et intérêts)."
              : "Si vous laissez la mensualité vide, elle est calculée à partir du capital, du taux et de la durée."}
          </DialogDescription>
        </DialogHeader>
        <DebtForm debt={debt} onDone={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  )
}
