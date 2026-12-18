"use client"

import { FoldHorizontal, UnfoldHorizontal } from "lucide-react"
import { useOptimistic, useTransition } from "react"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"
import { setContentWidthAction } from "@/features/preferences/actions"

export function WidthToggle({ fullWidth }: { fullWidth: boolean }) {
  const [, start] = useTransition()
  const [full, setFull] = useOptimistic(fullWidth)
  const label = full ? "Largeur centrée" : "Pleine largeur"
  return (
    <Button
      variant="ghost"
      size="icon"
      className="hidden md:inline-flex"
      aria-label={label}
      title={label}
      onClick={() =>
        start(async () => {
          setFull(!full)
          await setContentWidthAction(full ? "boxed" : "full")
        })
      }
    >
      {/* « Étendre » (flèches vers l'extérieur) en mode centré ; « Resserrer » en pleine largeur */}
      <UnfoldHorizontal
        className={cn(
          "size-4 transition-all duration-300",
          full ? "scale-0 rotate-90 opacity-0" : "scale-100 rotate-0 opacity-100",
        )}
      />
      <FoldHorizontal
        className={cn(
          "absolute size-4 transition-all duration-300",
          full ? "scale-100 rotate-0 opacity-100" : "scale-0 -rotate-90 opacity-0",
        )}
      />
    </Button>
  )
}
