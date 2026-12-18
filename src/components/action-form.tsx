"use client"

import { useTransition, type ComponentProps } from "react"

/**
 * Formulaire lié à une action serveur (useActionState) qui CONSERVE la saisie en cas d'erreur.
 * React 19 réinitialise les formulaires `action={fn}` après chaque soumission, ce qui efface
 * les champs quand la validation échoue ; ici on soumet via onSubmit pour éviter ce reset.
 */
export function ActionForm({
  action,
  ...props
}: Omit<ComponentProps<"form">, "action"> & { action: (formData: FormData) => void }) {
  const [, startTransition] = useTransition()
  return (
    <form
      {...props}
      onSubmit={(e) => {
        e.preventDefault()
        const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLElement | null
        const data = new FormData(e.currentTarget, submitter)
        startTransition(() => action(data))
      }}
    />
  )
}
