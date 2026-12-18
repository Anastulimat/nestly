import type { ComponentProps } from "react"
import { DatePicker } from "@/components/date-picker"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import type { ActionState } from "@/lib/action"

type Props = ComponentProps<typeof Input> & { label: string; name: string; state?: ActionState }

export function Field({ label, name, state, ...props }: Props) {
  const err = state?.fieldErrors?.[name]?.[0]
  return (
    <div className="grid gap-2">
      <Label htmlFor={name}>{label}</Label>
      {props.type === "date" ? (
        <DatePicker
          id={name}
          name={name}
          defaultValue={props.defaultValue == null ? "" : String(props.defaultValue)}
          required={props.required}
          invalid={!!err}
        />
      ) : (
        <Input
          id={name}
          name={name}
          aria-invalid={!!err}
          aria-describedby={err ? `${name}-err` : undefined}
          {...props}
        />
      )}
      {err && (
        <p id={`${name}-err`} className="text-destructive text-sm">
          {err}
        </p>
      )}
    </div>
  )
}

export function FormStatus({ state }: { state?: ActionState }) {
  if (state?.error)
    return (
      <p role="alert" className="text-destructive text-sm">
        {state.error}
      </p>
    )
  if (state?.success)
    return (
      <p role="status" className="text-sm text-emerald-600 dark:text-emerald-400">
        {state.success}
      </p>
    )
  return null
}
