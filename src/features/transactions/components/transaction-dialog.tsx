"use client"

import { Sparkles } from "lucide-react"
import { useActionState, useRef, useState } from "react"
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
import { CategoryIcon } from "@/lib/category-icons"
import type { ActionState } from "@/lib/action"
import { cn } from "@/lib/utils"
import { suggestCategoryAction } from "@/features/rules/actions"
import { createTransactionAction, updateTransactionAction } from "../actions"

export type AccountOption = { id: string; name: string; color?: string | null }
export type CategoryOption = {
  id: string
  name: string
  type: "INCOME" | "EXPENSE"
  icon?: string | null
  color?: string | null
}
export type EditableTransaction = {
  id: string
  type: "INCOME" | "EXPENSE"
  amount: string
  date: string
  description: string
  accountId: string
  categoryId: string | null
  note: string | null
  tags: string[]
}

function TransactionForm({
  accounts,
  categories,
  transaction,
  defaultAccountId,
  onDone,
}: {
  accounts: AccountOption[]
  categories: CategoryOption[]
  transaction?: EditableTransaction
  defaultAccountId?: string
  onDone: () => void
}) {
  const [state, action, pending] = useActionState(async (prev: ActionState, fd: FormData) => {
    const r = transaction
      ? await updateTransactionAction(transaction.id, prev, fd)
      : await createTransactionAction(prev, fd)
    if (r?.success) {
      toast.success(r.success)
      onDone()
    }
    return r
  }, undefined)
  const [type, setType] = useState<"INCOME" | "EXPENSE">(transaction?.type ?? "EXPENSE")
  const [categoryId, setCategoryId] = useState(transaction?.categoryId ?? "")
  // catégorie posée par une règle (tant que l'utilisateur n'a pas choisi lui-même)
  const [autoId, setAutoId] = useState("")
  const touched = useRef(!!transaction?.categoryId)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const suggest = (description: string) => {
    clearTimeout(timer.current)
    if (touched.current || description.trim().length < 2) return
    timer.current = setTimeout(async () => {
      const id = await suggestCategoryAction(description, type)
      if (touched.current) return
      setAutoId(id ?? "")
      setCategoryId(id ?? "")
    }, 300)
  }
  const today = new Date().toLocaleDateString("sv-SE")
  const err = (n: string) => state?.fieldErrors?.[n]?.[0]
  const options = categories.filter((c) => c.type === type)

  return (
    <ActionForm action={action} className="grid gap-4">
      <div
        className="bg-muted grid grid-cols-2 gap-1 rounded-lg p-1"
        role="radiogroup"
        aria-label="Type d'opération"
      >
        {(
          [
            ["EXPENSE", "Dépense"],
            ["INCOME", "Revenu"],
          ] as const
        ).map(([v, label]) => (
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
                setAutoId("")
              }}
            />
            {label}
          </label>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field
          label="Montant (€)"
          name="amount"
          inputMode="decimal"
          placeholder="0,00"
          defaultValue={transaction?.amount}
          required
          state={state}
        />
        <Field
          label="Date"
          name="date"
          type="date"
          defaultValue={transaction?.date ?? today}
          required
          state={state}
        />
      </div>
      <Field
        label="Description"
        name="description"
        placeholder="Courses du samedi"
        defaultValue={transaction?.description}
        required
        state={state}
        onChange={(e) => suggest(e.target.value)}
      />
      <div className="grid grid-cols-2 gap-3">
        <div className="grid gap-2">
          <Label htmlFor="accountId">Compte</Label>
          <SelectInput
            id="accountId"
            name="accountId"
            defaultValue={transaction?.accountId ?? defaultAccountId ?? accounts[0]?.id}
            invalid={!!err("accountId")}
            options={accounts.map((a) => ({
              value: a.id,
              label: a.name,
              icon: <ColorDot color={a.color} />,
            }))}
          />
          {err("accountId") && <p className="text-destructive text-sm">{err("accountId")}</p>}
        </div>
        <div className="grid gap-2">
          <Label htmlFor="categoryId">Catégorie</Label>
          <SelectInput
            id="categoryId"
            name="categoryId"
            value={categoryId}
            onValueChange={(v) => {
              touched.current = true
              setAutoId("")
              setCategoryId(v)
            }}
            options={[
              { value: "", label: "Sans catégorie", muted: true },
              ...options.map((c) => ({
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
          {autoId && categoryId === autoId && (
            <p className="text-primary flex items-center gap-1 text-xs">
              <Sparkles className="size-3" /> Choisie automatiquement par une règle
            </p>
          )}
        </div>
      </div>
      <Field
        label="Étiquettes (séparées par des virgules)"
        name="tags"
        placeholder="vacances, cadeau"
        defaultValue={transaction?.tags.join(", ")}
        state={state}
      />
      <Field
        label="Note (facultatif)"
        name="note"
        defaultValue={transaction?.note ?? ""}
        state={state}
      />
      <FormStatus state={state} />
      <Button type="submit" disabled={pending}>
        {transaction ? "Enregistrer" : "Ajouter"}
      </Button>
    </ActionForm>
  )
}

export function TransactionDialog({
  accounts,
  categories,
  transaction,
  defaultAccountId,
  trigger,
  open: openProp,
  onOpenChange,
}: {
  accounts: AccountOption[]
  categories: CategoryOption[]
  transaction?: EditableTransaction
  defaultAccountId?: string
  trigger?: React.ReactElement
  open?: boolean
  onOpenChange?: (o: boolean) => void
}) {
  const [inner, setInner] = useState(false)
  const open = openProp ?? inner
  const setOpen = onOpenChange ?? setInner
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      {trigger && <DialogTrigger render={trigger} />}
      {/* un peu plus large que les autres dialogues : « Autres dépenses » doit tenir dans la liste Catégorie */}
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {transaction ? "Modifier la transaction" : "Nouvelle transaction"}
          </DialogTitle>
          <DialogDescription>
            Pour déplacer de l&apos;argent entre deux comptes, utilisez plutôt un virement.
          </DialogDescription>
        </DialogHeader>
        <TransactionForm
          accounts={accounts}
          categories={categories}
          transaction={transaction}
          defaultAccountId={defaultAccountId}
          onDone={() => setOpen(false)}
        />
      </DialogContent>
    </Dialog>
  )
}
