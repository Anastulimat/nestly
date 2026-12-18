"use client"

import { Trash2 } from "lucide-react"
import { useRouter } from "next/navigation"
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
  DialogTrigger,
} from "@/components/ui/dialog"
import { deleteDebtAction } from "../actions"

export function DebtDelete({ id, name, payments }: { id: string; name: string; payments: number }) {
  const [open, setOpen] = useState(false)
  const [pending, start] = useTransition()
  const router = useRouter()
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger render={<Button variant="outline" className="text-destructive" />}>
        <Trash2 className="size-4" /> Supprimer
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Supprimer « {name} » ?</DialogTitle>
          <DialogDescription>
            {payments > 0
              ? `Les ${payments} remboursement${payments > 1 ? "s" : ""} enregistré${payments > 1 ? "s" : ""} seront supprimés avec le crédit. `
              : ""}
            Les dépenses déjà ajoutées à vos transactions ne sont pas modifiées.
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button variant="outline" onClick={() => setOpen(false)}>
            Annuler
          </Button>
          <Button
            variant="destructive"
            disabled={pending}
            onClick={() =>
              start(async () => {
                const r = await deleteDebtAction(id)
                if (r?.error) return void toast.error(r.error)
                toast.success(r?.success ?? "Crédit supprimé.")
                router.push("/debts")
              })
            }
          >
            Supprimer
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
