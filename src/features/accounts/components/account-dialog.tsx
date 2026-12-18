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
import { SelectInput } from "@/components/select-input"
import type { ActionState } from "@/lib/action"
import { createAccountAction, updateAccountAction } from "../actions"
import { ColorSwatches } from "@/components/color-swatches"
import { ACCOUNT_TYPES } from "../constants"

const DEFAULT_COLOR = "#14b8a6"

export type EditableAccount = {
  id: string
  name: string
  type: keyof typeof ACCOUNT_TYPES
  initialBalance: string
  isShared: boolean
  color: string | null
  canChangeVisibility: boolean
}

function AccountForm({ account, onDone }: { account?: EditableAccount; onDone: () => void }) {
  const [state, action, pending] = useActionState(async (prev: ActionState, fd: FormData) => {
    const r = account
      ? await updateAccountAction(account.id, prev, fd)
      : await createAccountAction(prev, fd)
    if (r?.success) {
      toast.success(r.success)
      onDone()
    }
    return r
  }, undefined)
  const [color, setColor] = useState(account?.color ?? DEFAULT_COLOR)
  const lockVisibility = !!account && !account.canChangeVisibility

  return (
    <ActionForm action={action} className="grid gap-4">
      <Field
        label="Nom du compte"
        name="name"
        defaultValue={account?.name}
        placeholder="Compte joint"
        required
        state={state}
      />
      <div className="grid gap-2">
        <Label htmlFor="type">Type</Label>
        <SelectInput
          id="type"
          name="type"
          defaultValue={account?.type ?? "CHECKING"}
          options={Object.entries(ACCOUNT_TYPES).map(([k, v]) => ({
            value: k,
            label: v.label,
            icon: <v.icon className="text-muted-foreground size-4" />,
          }))}
        />
      </div>
      <Field
        label="Solde initial (€)"
        name="initialBalance"
        inputMode="decimal"
        defaultValue={account?.initialBalance ?? "0"}
        required
        state={state}
      />
      <fieldset className="grid gap-2" disabled={lockVisibility}>
        <legend className="text-sm font-medium">Visibilité</legend>
        <div className="grid grid-cols-2 gap-2">
          {[
            { v: "shared", t: "Commun", d: "Visible par tout le foyer" },
            { v: "private", t: "Privé", d: "Visible par vous seul" },
          ].map((o) => (
            <label
              key={o.v}
              className="has-checked:border-primary has-checked:bg-accent flex cursor-pointer flex-col rounded-lg border p-3 text-sm has-disabled:opacity-60"
            >
              <input
                type="radio"
                name="visibility"
                value={o.v}
                defaultChecked={(account?.isShared ?? true) === (o.v === "shared")}
                className="sr-only"
              />
              <span className="font-medium">{o.t}</span>
              <span className="text-muted-foreground text-xs">{o.d}</span>
            </label>
          ))}
        </div>
        {lockVisibility && (
          <input type="hidden" name="visibility" value={account.isShared ? "shared" : "private"} />
        )}
      </fieldset>
      <ColorSwatches value={color} onChange={setColor} />
      <FormStatus state={state} />
      <Button type="submit" disabled={pending}>
        {account ? "Enregistrer" : "Créer le compte"}
      </Button>
    </ActionForm>
  )
}

export function AccountDialog({
  account,
  trigger,
}: {
  account?: EditableAccount
  trigger: React.ReactElement
}) {
  const [open, setOpen] = useState(false)
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={trigger} />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{account ? "Modifier le compte" : "Nouveau compte"}</DialogTitle>
          <DialogDescription>
            {account
              ? "Le solde actuel inclut toutes les transactions du compte."
              : "Renseignez le solde actuel : il sert de point de départ."}
          </DialogDescription>
        </DialogHeader>
        <AccountForm account={account} onDone={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  )
}
