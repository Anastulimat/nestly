"use client"

import { Trash2 } from "lucide-react"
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
import { deleteGoalAction } from "../actions"

export function GoalDelete({ id, name, count }: { id: string; name: string; count: number }) {
  const [open, setOpen] = useState(false)
  const [pending, start] = useTransition()
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={<Button variant="ghost" size="icon" aria-label={`Supprimer l'objectif ${name}`} />}
      >
        <Trash2 className="text-destructive size-4" />
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Supprimer « {name} » ?</DialogTitle>
          <DialogDescription>
            {count > 0
              ? `Les ${count} versement${count > 1 ? "s" : ""} enregistré${count > 1 ? "s" : ""} seront supprimés avec l'objectif. `
              : ""}
            Aucune transaction de vos comptes n&apos;est modifiée.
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
                const r = await deleteGoalAction(id)
                if (r?.error) return void toast.error(r.error)
                toast.success(r?.success ?? "Objectif supprimé.")
                setOpen(false)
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
