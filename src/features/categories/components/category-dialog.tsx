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
import { ColorSwatches } from "@/components/color-swatches"
import { Field, FormStatus } from "@/components/form-field"
import type { ActionState } from "@/lib/action"
import { CATEGORY_COLORS, CATEGORY_ICONS } from "@/lib/category-icons"
import { cn } from "@/lib/utils"
import { createCategoryAction, updateCategoryAction } from "../actions"

export type EditableCategory = {
  id: string
  name: string
  type: "INCOME" | "EXPENSE"
  icon: string | null
  color: string | null
}

function CategoryForm({ category, onDone }: { category?: EditableCategory; onDone: () => void }) {
  const [state, action, pending] = useActionState(async (prev: ActionState, fd: FormData) => {
    const r = category
      ? await updateCategoryAction(category.id, prev, fd)
      : await createCategoryAction(prev, fd)
    if (r?.success) {
      toast.success(r.success)
      onDone()
    }
    return r
  }, undefined)
  const [type, setType] = useState(category?.type ?? "EXPENSE")
  const [icon, setIcon] = useState(
    category?.icon && category.icon in CATEGORY_ICONS ? category.icon : "tag",
  )
  const [color, setColor] = useState(category?.color ?? CATEGORY_COLORS[0])

  return (
    <ActionForm action={action} className="grid gap-4">
      <Field label="Nom" name="name" defaultValue={category?.name} required state={state} />
      <fieldset className="grid gap-2" disabled={!!category}>
        <legend className="text-sm font-medium">Type</legend>
        <div className="bg-muted grid grid-cols-2 gap-1 rounded-lg p-1">
          {(
            [
              ["EXPENSE", "Dépense"],
              ["INCOME", "Revenu"],
            ] as const
          ).map(([v, label]) => (
            <label
              key={v}
              className={cn(
                "cursor-pointer rounded-md py-1.5 text-center text-sm font-medium",
                type === v ? "bg-background shadow-sm" : "text-muted-foreground",
                category && "cursor-not-allowed opacity-70",
              )}
            >
              <input
                type="radio"
                name="type"
                value={v}
                checked={type === v}
                onChange={() => setType(v)}
                className="sr-only"
              />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="grid gap-2">
        <Label>Icône</Label>
        <div className="grid grid-cols-7 gap-1.5" role="radiogroup" aria-label="Icône">
          {Object.entries(CATEGORY_ICONS).map(([name, Icon]) => (
            <label key={name} className="cursor-pointer" title={name}>
              <input
                type="radio"
                name="icon"
                value={name}
                checked={icon === name}
                onChange={() => setIcon(name)}
                className="peer sr-only"
              />
              <span className="peer-checked:bg-accent peer-checked:border-primary peer-focus-visible:ring-ring hover:bg-muted flex size-9 items-center justify-center rounded-lg border border-transparent peer-focus-visible:ring-2">
                <Icon className="size-4" />
              </span>
              <span className="sr-only">{name}</span>
            </label>
          ))}
        </div>
      </div>
      <ColorSwatches value={color} onChange={setColor} />
      <FormStatus state={state} />
      <Button type="submit" disabled={pending}>
        {category ? "Enregistrer" : "Créer la catégorie"}
      </Button>
    </ActionForm>
  )
}

export function CategoryDialog({
  category,
  trigger,
}: {
  category?: EditableCategory
  trigger: React.ReactElement
}) {
  const [open, setOpen] = useState(false)
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={trigger} />
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{category ? "Modifier la catégorie" : "Nouvelle catégorie"}</DialogTitle>
          <DialogDescription>
            {category
              ? "Le type d'une catégorie ne peut pas être modifié."
              : "Elle sera disponible pour tout le foyer."}
          </DialogDescription>
        </DialogHeader>
        <CategoryForm category={category} onDone={() => setOpen(false)} />
      </DialogContent>
    </Dialog>
  )
}
