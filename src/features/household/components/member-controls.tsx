"use client"

import { useState, useTransition } from "react"
import { SelectInput } from "@/components/select-input"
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
import { ROLE_LABELS } from "@/lib/permissions"
import { toast } from "@/lib/toast"
import { removeMemberAction, updateMemberRoleAction } from "../actions"

type Role = "ADMIN" | "MEMBER" | "CHILD"

/** Changement de rôle : enregistré dès qu'on choisit, sans bouton « OK ». */
export function RoleSelect({
  id,
  role,
  disabled,
  name,
}: {
  id: string
  role: Role
  disabled?: boolean
  name: string
}) {
  const [pending, start] = useTransition()
  return (
    <SelectInput
      aria-label={`Rôle de ${name}`}
      value={role}
      disabled={disabled || pending}
      className="h-9 w-48"
      onValueChange={(next) => {
        if (next === role) return
        const fd = new FormData()
        fd.set("id", id)
        fd.set("role", next)
        start(async () => {
          await updateMemberRoleAction(fd)
          toast.success("Rôle mis à jour")
        })
      }}
      options={(["ADMIN", "MEMBER", "CHILD"] as const).map((r) => ({
        value: r,
        label: ROLE_LABELS[r],
      }))}
    />
  )
}

/** Retrait d'un membre, avec confirmation. */
export function RemoveMember({ id, name }: { id: string; name: string }) {
  const [open, setOpen] = useState(false)
  const [pending, start] = useTransition()
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={
          <Button variant="ghost" size="sm" className="text-destructive hover:text-destructive" />
        }
      >
        Retirer
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Retirer {name} du foyer ?</DialogTitle>
          <DialogDescription>
            Cette personne n&apos;aura plus accès aux comptes ni aux transactions du foyer. Ses
            saisies passées sont conservées.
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
                const fd = new FormData()
                fd.set("id", id)
                await removeMemberAction(fd)
                toast.success("Membre retiré")
                setOpen(false)
              })
            }
          >
            Retirer
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
