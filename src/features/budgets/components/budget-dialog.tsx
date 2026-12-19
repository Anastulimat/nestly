"use client"

import { Plus } from "lucide-react"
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
import { ColorSwatches } from "@/components/color-swatches"
import { IconPicker } from "@/components/icon-picker"
import { CATEGORY_COLORS, CategoryIcon } from "@/lib/category-icons"
import { SUGGESTED_EXPENSE_CATEGORIES } from "@/lib/default-categories"
import type { ActionState } from "@/lib/action"
import { saveBudgetAction } from "../actions"
import { NEW_CATEGORY } from "../schemas"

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
  existingNames,
  allowNewCategory,
  budget,
  onDone,
}: {
  month: string
  monthLabel: string
  categories: BudgetCategory[]
  existingNames: string[]
  allowNewCategory: boolean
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
  const canCreate = allowNewCategory && !budget
  const [categoryId, setCategoryId] = useState(
    budget?.categoryId ?? categories[0]?.id ?? (canCreate ? NEW_CATEGORY : ""),
  )
  const categoryError = state?.fieldErrors?.categoryId?.[0]
  const isNew = categoryId === NEW_CATEGORY
  const [newName, setNewName] = useState("")
  const [newIcon, setNewIcon] = useState("tag")
  const [newColor, setNewColor] = useState(CATEGORY_COLORS[0])
  // suggestions : catégories courantes qui n'existent pas encore dans le foyer
  const taken = new Set(existingNames.map((n) => n.toLowerCase()))
  const suggestions = SUGGESTED_EXPENSE_CATEGORIES.filter((s) => !taken.has(s.name.toLowerCase()))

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
          options={[
            ...categories.map((c) => ({
              value: c.id,
              label: c.name,
              icon: (
                <CategoryIcon
                  name={c.icon}
                  color={c.color}
                  className="flex size-6 items-center justify-center rounded-md [&_svg]:size-3.5"
                />
              ),
            })),
            ...(canCreate
              ? [
                  {
                    value: NEW_CATEGORY,
                    label: "Nouvelle catégorie…",
                    icon: (
                      <span className="bg-primary/10 text-primary flex size-6 items-center justify-center rounded-md">
                        <Plus className="size-3.5" />
                      </span>
                    ),
                  },
                ]
              : []),
          ]}
        />
        {categoryError && <p className="text-destructive text-sm">{categoryError}</p>}
      </div>
      {isNew && (
        <div className="bg-muted/40 grid gap-4 rounded-xl border p-3">
          <Field
            label="Nom de la nouvelle catégorie"
            name="newName"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="Ex. Assurances"
            required
            state={state}
          />
          {suggestions.length > 0 && (
            <div className="grid gap-2">
              <span className="text-muted-foreground text-xs">Suggestions</span>
              <div className="flex flex-wrap gap-1.5">
                {suggestions.map((s) => (
                  <button
                    key={s.name}
                    type="button"
                    onClick={() => {
                      setNewName(s.name)
                      setNewIcon(s.icon)
                      setNewColor(s.color)
                    }}
                    className="hover:bg-accent inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors"
                  >
                    <span
                      className="size-2 rounded-full"
                      style={{ backgroundColor: s.color }}
                      aria-hidden
                    />
                    {s.name}
                  </button>
                ))}
              </div>
            </div>
          )}
          <IconPicker value={newIcon} onChange={setNewIcon} name="newIcon" />
          <ColorSwatches value={newColor} onChange={setNewColor} name="newColor" />
        </div>
      )}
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
      <Button type="submit" disabled={pending || !categoryId || (isNew && !newName.trim())}>
        {budget ? "Enregistrer" : `Créer le budget de ${monthLabel}`}
      </Button>
    </ActionForm>
  )
}

export function BudgetDialog({
  month,
  monthLabel,
  categories,
  existingNames = [],
  allowNewCategory = false,
  budget,
  trigger,
}: {
  month: string
  monthLabel: string
  categories: BudgetCategory[]
  /** noms des catégories de dépense déjà présentes (pour ne proposer que les suggestions manquantes) */
  existingNames?: string[]
  /** affiche « Nouvelle catégorie… » dans la liste */
  allowNewCategory?: boolean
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
          existingNames={existingNames}
          allowNewCategory={allowNewCategory}
          budget={budget}
          onDone={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  )
}
