"use client"

import { Wand2 } from "lucide-react"
import { useTransition } from "react"
import { Button } from "@/components/ui/button"
import { toast } from "@/lib/toast"
import { applyRulesAction } from "../actions"

export function ApplyRules() {
  const [pending, start] = useTransition()
  return (
    <Button
      variant="outline"
      disabled={pending}
      onClick={() =>
        start(async () => {
          const r = await applyRulesAction()
          if (r?.error) return void toast.error(r.error)
          toast.success(
            r?.success ?? "Règles appliquées.",
            "Seules les transactions sans catégorie sont touchées.",
          )
        })
      }
    >
      <Wand2 className="size-4" />{" "}
      {pending ? "Application…" : "Appliquer aux transactions sans catégorie"}
    </Button>
  )
}
