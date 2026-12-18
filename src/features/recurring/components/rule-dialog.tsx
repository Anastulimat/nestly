"use client"

import { useActionState, useState } from "react"
import { toast } from "@/lib/toast"
import { ActionForm } from "@/components/action-form"
import { ColorDot, SelectInput } from "@/components/select-input"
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
import { Label } from "@/components/ui/label"
import type { ActionState } from "@/lib/action"
import { CategoryIcon } from "@/lib/category-icons"
import { cn } from "@/lib/utils"
import { createRuleAction, updateRuleAction } from "../actions"
import { FREQUENCIES } from "../schedule"

export type RuleAccount = { id: string; name: string; color: string | null; isArchived: boolean }
export type RuleCategory = {
  id: string
  name: string
  type: "INCOME" | "EXPENSE"
  icon: string | null
  color: string | null
}
export type EditableRule = {
  id: string
  type: "INCOME" | "EXPENSE" | "TRANSFER"
  amount: string
  description: string
  frequency: keyof typeof FREQUENCIES
  startDate: string
  endDate: string | null
  accountId: string
  toAccountId: string | null
  categoryId: string | null
}

const TYPES = [
  ["EXPENSE", "Dépense"],
  ["INCOME", "Revenu"],
  ["TRANSFER", "Virement"],
] as const

function RuleForm({
  rule,
  accounts,
  categories,
  onDone,
}: {
  rule?: EditableRule
  accounts: RuleAccount[]
  categories: RuleCategory[]
  onDone: () => void
}) {
  const [state, action, pending] = useActionState(async (prev: ActionState, fd: FormData) => {
    const r = rule ? await updateRuleAction(rule.id, prev, fd) : await createRuleAction(prev, fd)
    if (r?.success) {
      toast.success(r.success)
      onDone()
    }
    return r
  }, undefined)
  const [type, setType] = useState<"INCOME" | "EXPENSE" | "TRANSFER">(rule?.type ?? "EXPENSE")
  const [categoryId, setCategoryId] = useState(rule?.categoryId ?? "")
  const today = new Date().toLocaleDateString("sv-SE")
  const err = (n: string) => state?.fieldErrors?.[n]?.[0]
  const accountOptions = accounts.map((a) => ({
    value: a.id,
    label: a.isArchived ? `${a.name} (archivé)` : a.name,
    icon: <ColorDot color={a.color} />,
    muted: a.isArchived,
  }))
  const categoryOptions = categories.filter((c) => c.type === type)

  return (
    <ActionForm action={action} className="grid gap-4">
      <div
        className="bg-muted grid grid-cols-3 gap-1 rounded-lg p-1"
        role="radiogroup"
        aria-label="Type d'opération"
      >
        {TYPES.map(([v, label]) => (
          <label
            key={v}
            className={cn(
              "cursor-pointer rounded-md py-1.5 text-center text-sm font-medium transition",
              type === v ? "bg-background shadow-sm" : "text-muted-foreground",
            )}
          >
            <input
              type="radio"
              name="type"
              value={v}
              checked={type === v}
              className="sr-only"
              onChange={() => {
                setType(v)
                setCategoryId("")
              }}
            />
            {label}
          </label>
        ))}
      </div>
      <Field
        label="Description"
        name="description"
        placeholder="Loyer"
        defaultValue={rule?.description}
        required
        state={state}
      />
      <div className="grid grid-cols-2 gap-3">
        <Field
          label="Montant (€)"
          name="amount"
          inputMode="decimal"
          placeholder="0,00"
          defaultValue={rule?.amount}
          required
          state={state}
        />
        <div className="grid gap-2">
          <Label htmlFor="frequency">Fréquence</Label>
          <SelectInput
            id="frequency"
            name="frequency"
            defaultValue={rule?.frequency ?? "MONTHLY"}
            options={Object.entries(FREQUENCIES).map(([k, v]) => ({ value: k, label: v.label }))}
          />
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field
          label="Première échéance"
          name="startDate"
          type="date"
          defaultValue={rule?.startDate ?? today}
          required
          state={state}
        />
        <Field
          label="Fin (facultatif)"
          name="endDate"
          type="date"
          defaultValue={rule?.endDate ?? ""}
          state={state}
        />
      </div>
      <p className="text-muted-foreground -mt-2 text-xs">
        Les échéances passées ne sont pas créées : la première est celle du jour ou la suivante.
      </p>
      <div className="grid grid-cols-2 gap-3">
        <div className="grid gap-2">
          <Label htmlFor="accountId">{type === "TRANSFER" ? "Compte source" : "Compte"}</Label>
          <SelectInput
            id="accountId"
            name="accountId"
            defaultValue={rule?.accountId ?? accounts.find((a) => !a.isArchived)?.id}
            invalid={!!err("accountId")}
            options={accountOptions}
          />
          {err("accountId") && <p className="text-destructive text-sm">{err("accountId")}</p>}
        </div>
        {type === "TRANSFER" ? (
          <div className="grid gap-2">
            <Label htmlFor="toAccountId">Compte destination</Label>
            <SelectInput
              id="toAccountId"
              name="toAccountId"
              defaultValue={rule?.toAccountId ?? ""}
              placeholder="Choisir un compte"
              invalid={!!err("toAccountId")}
              options={accountOptions}
            />
            {err("toAccountId") && <p className="text-destructive text-sm">{err("toAccountId")}</p>}
          </div>
        ) : (
          <div className="grid gap-2">
            <Label htmlFor="categoryId">Catégorie</Label>
            <SelectInput
              id="categoryId"
              name="categoryId"
              value={categoryId}
              onValueChange={setCategoryId}
              options={[
                { value: "", label: "Sans catégorie", muted: true },
                ...categoryOptions.map((c) => ({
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
              ]}
            />
          </div>
        )}
      </div>
      <FormStatus state={state} />
      <Button type="submit" disabled={pending}>
        {rule ? "Enregistrer" : "Créer la récurrence"}
      </Button>
    </ActionForm>
  )
}

export function RuleDialog({
  rule,
  accounts,
  categories,
  trigger,
}: {
  rule?: EditableRule
  accounts: RuleAccount[]
  categories: RuleCategory[]
  trigger: React.ReactElement
}) {
  const [open, setOpen] = useState(false)
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={trigger} />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{rule ? "Modifier la récurrence" : "Nouvelle récurrence"}</DialogTitle>
          <DialogDescription>
            Nestly crée automatiquement la transaction à chaque échéance, même si vous n&apos;ouvrez
            pas l&apos;application ce jour-là.
          </DialogDescription>
        </DialogHeader>
        <RuleForm
          rule={rule}
          accounts={accounts}
          categories={categories}
          onDone={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  )
}
