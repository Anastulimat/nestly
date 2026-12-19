"use client"

import { useActionState, useState, type ReactNode } from "react"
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
import { CategoryIcon } from "@/lib/category-icons"
import { toast } from "@/lib/toast"
import { createRuleAction, updateRuleAction } from "../actions"

export type RuleCategory = {
  id: string
  name: string
  type: "INCOME" | "EXPENSE"
  icon: string | null
  color: string | null
}

export type EditableRule = { id: string; keyword: string; categoryId: string }

function RuleForm({
  categories,
  defaultCategoryId,
  rule,
  onDone,
}: {
  categories: RuleCategory[]
  defaultCategoryId?: string
  rule?: EditableRule
  onDone: () => void
}) {
  const [state, action, pending] = useActionState(async (prev: ActionState, fd: FormData) => {
    const r = rule ? await updateRuleAction(rule.id, prev, fd) : await createRuleAction(prev, fd)
    if (r?.success) {
      toast.success(r.success, "Elle s'applique aux prochaines saisies et imports.")
      onDone()
    }
    return r
  }, undefined)
  const err = state?.fieldErrors?.categoryId?.[0]
  return (
    <ActionForm action={action} className="grid gap-4">
      <Field
        label="Si la description contient"
        name="keyword"
        placeholder="carrefour"
        defaultValue={rule?.keyword}
        required
        autoFocus
        state={state}
      />
      <div className="grid gap-2">
        <Label htmlFor="categoryId">Alors la catégorie est</Label>
        <SelectInput
          id="categoryId"
          name="categoryId"
          defaultValue={rule?.categoryId ?? defaultCategoryId}
          invalid={!!err}
          placeholder="Choisir une catégorie"
          options={categories.map((c) => ({
            value: c.id,
            label: c.type === "INCOME" ? `${c.name} · Revenu` : c.name,
            icon: (
              <CategoryIcon
                name={c.icon}
                color={c.color}
                className="flex size-6 items-center justify-center rounded-md [&_svg]:size-3.5"
              />
            ),
          }))}
        />
        {err && <p className="text-destructive text-sm">{err}</p>}
      </div>
      <p className="text-muted-foreground text-xs">
        La casse, les accents et la ponctuation sont ignorés, et le mot doit être entier (« eau » ne
        correspond pas à « bureau »). Si plusieurs règles conviennent, la plus précise gagne.
      </p>
      <FormStatus state={state} />
      <Button type="submit" disabled={pending}>
        {pending ? "Enregistrement…" : rule ? "Enregistrer" : "Créer la règle"}
      </Button>
    </ActionForm>
  )
}

export function RuleDialog({
  categories,
  defaultCategoryId,
  rule,
  trigger,
}: {
  categories: RuleCategory[]
  defaultCategoryId?: string
  rule?: EditableRule
  trigger: ReactNode
}) {
  const [open, setOpen] = useState(false)
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={trigger as React.ReactElement} />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{rule ? "Modifier la règle" : "Nouvelle règle"}</DialogTitle>
          <DialogDescription>
            Classe automatiquement les opérations dont la description contient un mot.
          </DialogDescription>
        </DialogHeader>
        <RuleForm
          categories={categories}
          defaultCategoryId={defaultCategoryId}
          rule={rule}
          onDone={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  )
}
