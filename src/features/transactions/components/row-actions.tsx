"use client"

import { MoreHorizontal, Pencil, Trash2 } from "lucide-react"
import { useState, useTransition } from "react"
import { toast } from "@/lib/toast"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { deleteTransactionAction } from "../actions"
import {
  TransactionDialog,
  type AccountOption,
  type CategoryOption,
  type EditableTransaction,
} from "./transaction-dialog"

export function RowActions({
  id,
  label,
  editable,
  accounts,
  categories,
}: {
  id: string
  label: string
  editable: EditableTransaction | null // null = virement (suppression uniquement)
  accounts: AccountOption[]
  categories: CategoryOption[]
}) {
  const [edit, setEdit] = useState(false)
  const [del, setDel] = useState(false)
  const [pending, start] = useTransition()
  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger
          render={<Button variant="ghost" size="icon" aria-label={`Actions pour ${label}`} />}
        >
          <MoreHorizontal className="size-4" />
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          {editable && (
            <DropdownMenuItem onClick={() => setEdit(true)}>
              <Pencil className="size-4" /> Modifier
            </DropdownMenuItem>
          )}
          <DropdownMenuItem variant="destructive" onClick={() => setDel(true)}>
            <Trash2 className="size-4" /> Supprimer
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {editable && (
        <TransactionDialog
          accounts={accounts}
          categories={categories}
          transaction={editable}
          open={edit}
          onOpenChange={setEdit}
        />
      )}

      <Dialog open={del} onOpenChange={setDel}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Supprimer cette transaction ?</DialogTitle>
            <DialogDescription>
              « {label} » sera définitivement supprimée et le solde du compte sera recalculé.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDel(false)}>
              Annuler
            </Button>
            <Button
              variant="destructive"
              disabled={pending}
              onClick={() =>
                start(async () => {
                  const r = await deleteTransactionAction(id)
                  if (r?.error) return void toast.error(r.error)
                  toast.success(r?.success ?? "Transaction supprimée.")
                  setDel(false)
                })
              }
            >
              Supprimer
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
