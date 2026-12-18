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
import { deleteCategoryAction } from "../actions"

export function CategoryDelete({ id, name, usage }: { id: string; name: string; usage: number }) {
  const [open, setOpen] = useState(false)
  const [pending, start] = useTransition()
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={<Button variant="ghost" size="icon" aria-label={`Supprimer ${name}`} />}
      >
        <Trash2 className="text-destructive size-4" />
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Supprimer « {name} » ?</DialogTitle>
          <DialogDescription>
            {usage > 0
              ? `${usage} transaction${usage > 1 ? "s" : ""} passeront « sans catégorie ». Les budgets liés à cette catégorie seront supprimés.`
              : "Cette catégorie n'est utilisée par aucune transaction. Les budgets liés seront supprimés."}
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
                const r = await deleteCategoryAction(id)
                if (r?.error) return void toast.error(r.error)
                toast.success(r?.success ?? "Catégorie supprimée.")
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
