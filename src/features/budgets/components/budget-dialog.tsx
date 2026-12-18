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
import { CategoryIcon } from "@/lib/category-icons"
import type { ActionState } from "@/lib/action"
import { saveBudgetAction } from "../actions"

export type BudgetCategory = {
  id: string
  name: string
  icon: string | null
  color: string | null
}

export type EditableBudget = { categoryId: string; amount: string; rollover: boolean }

function BudgetForm({
  month,
  monthLabel,
  categories,
  budget,
  onDone,
}: {
  month: string
  monthLabel: string
  categories: BudgetCategory[]
  budget?: EditableBudget
  onDone: () => void
}) {
  const [state, action, pending] = useActionState(async (prev: ActionState, fd: FormData) => {
    const r = await saveBudgetAction(prev, fd)
    if (r?.success) {
      toast.success(r.success)
      onDone()
    }
    return r
  }, undefined)
  const [categoryId, setCategoryId] = useState(budget?.categoryId ?? categories[0]?.id ?? "")
  const categoryError = state?.fieldErrors?.categoryId?.[0]

  return (
    <ActionForm action={action} className="grid gap-4">
      <input type="hidden" name="month" value={month} />
      <div className="grid gap-2">
        <Label htmlFor="categoryId">Catégorie</Label>
        {/* en modification la catégorie est fixée : on ne change que le montant et le report */}
        <input type="hidden" name="categoryId" value={categoryId} />
        <SelectInput
          id="categoryId"
          value={categoryId}
          onValueChange={setCategoryId}
          disabled={!!budget}
          invalid={!!categoryError}
          placeholder="Choisir une catégorie"
          options={categories.map((c) => ({
            value: c.id,
            label: c.name,
            icon: (
              <CategoryIcon
                name={c.icon}
                color={c.color}
                className="flex size-6 items-center justify-center rounded-md [&_svg]:size-3.5"
              />
            ),
          }))}
        />
        {categoryError && <p className="text-destructive text-sm">{categoryError}</p>}
      </div>
      <Field
        label="Montant du budget (€)"
        name="amount"
        inputMode="decimal"
        defaultValue={budget?.amount}
        placeholder="400"
        required
        state={state}
      />
      <label className="flex cursor-pointer items-start gap-3 rounded-lg border p-3 text-sm">
        <input
          type="checkbox"
          name="rollover"
          defaultChecked={budget?.rollover}
          className="accent-primary mt-0.5 size-4"
        />
        <span className="grid gap-0.5">
          <span className="font-medium">Reporter le reste</span>
          <span className="text-muted-foreground text-xs">
            Ce qui n&apos;est pas dépensé le mois précédent s&apos;ajoute à ce budget.
          </span>
        </span>
      </label>
      <FormStatus state={state} />
      <Button type="submit" disabled={pending || !categoryId}>
        {budget ? "Enregistrer" : `Créer le budget de ${monthLabel}`}
      </Button>
    </ActionForm>
  )
}

export function BudgetDialog({
  month,
  monthLabel,
  categories,
  budget,
  trigger,
}: {
  month: string
  monthLabel: string
  categories: BudgetCategory[]
  budget?: EditableBudget
  trigger: React.ReactElement
}) {
  const [open, setOpen] = useState(false)
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={trigger} />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{budget ? "Modifier le budget" : "Nouveau budget"}</DialogTitle>
          <DialogDescription>
            Plafond de dépenses pour {monthLabel}. Une alerte s&apos;affiche à partir de 80 %.
          </DialogDescription>
        </DialogHeader>
        <BudgetForm
          month={month}
          monthLabel={monthLabel}
          categories={categories}
          budget={budget}
          onDone={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  )
}
