"use client"

import { Check, Circle, Eye, EyeOff, Mail } from "lucide-react"
import { useActionState, useEffect, useState } from "react"
import { ActionForm } from "@/components/action-form"
import { Field, FormStatus } from "@/components/form-field"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import type { ActionState } from "@/lib/action"
import { toast } from "@/lib/toast"
import { cn } from "@/lib/utils"
import { changePasswordAction, updateProfileAction } from "../actions"

/** Succès : notification Sileo ; erreurs : message sous le formulaire. */
function useSuccessToast(state: ActionState, title: (message: string) => string, text?: string) {
  useEffect(() => {
    if (state?.success) toast.success(title(state.success), text)
    // `state` change à chaque soumission : une notification par succès
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state])
}

export function ProfileForm({ name, email }: { name: string; email: string }) {
  const [state, action, pending] = useActionState(updateProfileAction, undefined)
  const [value, setValue] = useState(name)
  useSuccessToast(state, (m) => m)
  const trimmed = value.trim()
  const dirty = trimmed !== name && trimmed.length >= 2

  return (
    <ActionForm action={action} className="grid gap-4">
      <div className="grid items-start gap-4 md:grid-cols-2">
        <Field
          label="Nom affiché"
          name="name"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          autoComplete="name"
          required
          state={state}
        />
        <div className="grid gap-2">
          <Label htmlFor="email">Adresse e-mail</Label>
          <div className="relative">
            <Mail className="text-muted-foreground pointer-events-none absolute top-1/2 left-2.5 size-4 -translate-y-1/2" />
            <Input id="email" value={email} readOnly disabled className="pl-8" />
          </div>
          <p className="text-muted-foreground text-xs">
            Elle sert à vous connecter et ne peut pas être modifiée ici.
          </p>
        </div>
      </div>
      <FormStatus state={state?.error ? state : undefined} />
      <div className="flex items-center gap-3">
        <Button type="submit" disabled={pending || !dirty}>
          {pending ? "Enregistrement…" : "Enregistrer"}
        </Button>
        {dirty && (
          <Button type="button" variant="ghost" onClick={() => setValue(name)}>
            Annuler
          </Button>
        )}
      </div>
    </ActionForm>
  )
}

const RULES = [
  { label: "10 caractères minimum", test: (v: string) => v.length >= 10 },
  { label: "Une minuscule", test: (v: string) => /[a-z]/.test(v) },
  { label: "Une majuscule", test: (v: string) => /[A-Z]/.test(v) },
  { label: "Un chiffre", test: (v: string) => /\d/.test(v) },
]

const STRENGTH = [
  { label: "", bar: "bg-muted" },
  { label: "Trop faible", bar: "bg-red-500" },
  { label: "Faible", bar: "bg-amber-500" },
  { label: "Correct", bar: "bg-amber-500" },
  { label: "Solide", bar: "bg-emerald-500" },
]

function PasswordField({
  label,
  name,
  value,
  onChange,
  autoComplete,
  error,
  describedBy,
}: {
  label: string
  name: string
  value: string
  onChange: (v: string) => void
  autoComplete: string
  error?: string
  describedBy?: string
}) {
  const [shown, setShown] = useState(false)
  return (
    <div className="grid gap-2">
      <Label htmlFor={name}>{label}</Label>
      <div className="relative">
        <Input
          id={name}
          name={name}
          type={shown ? "text" : "password"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          autoComplete={autoComplete}
          required
          aria-invalid={!!error}
          aria-describedby={
            [error ? `${name}-err` : "", describedBy ?? ""].join(" ").trim() || undefined
          }
          className="pr-9"
        />
        <button
          type="button"
          onClick={() => setShown((s) => !s)}
          aria-label={shown ? "Masquer le mot de passe" : "Afficher le mot de passe"}
          aria-pressed={shown}
          className="text-muted-foreground hover:text-foreground absolute top-1/2 right-1.5 flex size-6 -translate-y-1/2 items-center justify-center rounded-md"
        >
          {shown ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
        </button>
      </div>
      {error && (
        <p id={`${name}-err`} className="text-destructive text-sm">
          {error}
        </p>
      )}
    </div>
  )
}

/** Champs et règles : état local, remis à zéro quand le formulaire est remonté après un succès. */
function PasswordFields({ state, pending }: { state: ActionState; pending: boolean }) {
  const [current, setCurrent] = useState("")
  const [next, setNext] = useState("")
  const passed = RULES.filter((r) => r.test(next)).length
  const valid = passed === RULES.length
  const strength = STRENGTH[next ? Math.max(1, passed) : 0]

  return (
    <>
      <div className="grid items-start gap-4 md:grid-cols-2">
        <PasswordField
          label="Mot de passe actuel"
          name="currentPassword"
          value={current}
          onChange={setCurrent}
          autoComplete="current-password"
          error={state?.fieldErrors?.currentPassword?.[0]}
        />
        <div className="grid gap-3">
          <PasswordField
            label="Nouveau mot de passe"
            name="newPassword"
            value={next}
            onChange={setNext}
            autoComplete="new-password"
            error={state?.fieldErrors?.newPassword?.[0]}
            describedBy="password-rules"
          />
          {next ? (
            <div className="grid gap-2" aria-live="polite">
              <div className="flex items-center gap-2">
                <div className="flex flex-1 gap-1" aria-hidden>
                  {[1, 2, 3, 4].map((i) => (
                    <span
                      key={i}
                      className={cn(
                        "h-1.5 flex-1 rounded-full transition-colors",
                        i <= passed ? strength.bar : "bg-muted",
                      )}
                    />
                  ))}
                </div>
                <span className="text-muted-foreground w-20 text-right text-xs">
                  {strength.label}
                </span>
              </div>
              <ul id="password-rules" className="flex flex-wrap gap-x-4 gap-y-1 text-xs">
                {RULES.map((r) => {
                  const ok = r.test(next)
                  return (
                    <li
                      key={r.label}
                      className={cn(
                        "flex items-center gap-1.5",
                        ok ? "text-emerald-600 dark:text-emerald-400" : "text-muted-foreground",
                      )}
                    >
                      {ok ? <Check className="size-3.5" /> : <Circle className="size-3.5" />}
                      {r.label}
                      <span className="sr-only">{ok ? " : respectée" : " : à respecter"}</span>
                    </li>
                  )
                })}
              </ul>
            </div>
          ) : (
            <p id="password-rules" className="text-muted-foreground text-xs">
              10 caractères minimum, avec une majuscule, une minuscule et un chiffre.
            </p>
          )}
        </div>
      </div>
      <FormStatus state={state?.error ? state : undefined} />
      <Button type="submit" disabled={pending || !current || !valid} className="w-fit">
        {pending ? "Modification…" : "Changer le mot de passe"}
      </Button>
    </>
  )
}

export function PasswordForm() {
  const [state, action, pending] = useActionState(changePasswordAction, undefined)
  useSuccessToast(state, () => "Mot de passe modifié", "Vos autres appareils ont été déconnectés.")
  return (
    <ActionForm action={action} key={state?.success ? "ok" : "form"} className="grid gap-4">
      <PasswordFields state={state} pending={pending} />
    </ActionForm>
  )
}
