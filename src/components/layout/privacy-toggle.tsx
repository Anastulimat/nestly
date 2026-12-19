"use client"

import { Eye, EyeOff } from "lucide-react"
import { useEffect, useOptimistic, useTransition } from "react"
import { Button } from "@/components/ui/button"
import { setPrivacyModeAction } from "@/features/preferences/actions"

const REVEAL_MS = 5000

/** Un clic (ou tap) sur un montant masqué le révèle quelques secondes. */
function useRevealOnClick() {
  useEffect(() => {
    const timers = new Map<Element, number>()
    const onClick = (e: MouseEvent) => {
      if (!document.documentElement.hasAttribute("data-privacy")) return
      const el = (e.target as Element | null)?.closest(".money")
      if (!el) return
      // Évite de déclencher le lien / bouton parent quand on ne fait que dévoiler le montant
      if (!el.hasAttribute("data-revealed")) {
        e.preventDefault()
        e.stopPropagation()
        el.setAttribute("data-revealed", "")
        timers.set(
          el,
          window.setTimeout(() => {
            el.removeAttribute("data-revealed")
            timers.delete(el)
          }, REVEAL_MS),
        )
      }
    }
    document.addEventListener("click", onClick, true)
    return () => {
      document.removeEventListener("click", onClick, true)
      timers.forEach((t, el) => {
        window.clearTimeout(t)
        el.removeAttribute("data-revealed")
      })
    }
  }, [])
}

export function PrivacyToggle({ hidden }: { hidden: boolean }) {
  const [, start] = useTransition()
  const [isHidden, setHidden] = useOptimistic(hidden)
  useRevealOnClick()
  const label = isHidden ? "Afficher les montants" : "Masquer les montants"

  return (
    <Button
      variant="ghost"
      size="icon"
      aria-label={label}
      aria-pressed={isHidden}
      title={label}
      onClick={() =>
        start(async () => {
          setHidden(!isHidden)
          document.documentElement.toggleAttribute("data-privacy", !isHidden)
          await setPrivacyModeAction(!isHidden)
        })
      }
    >
      {isHidden ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
    </Button>
  )
}
