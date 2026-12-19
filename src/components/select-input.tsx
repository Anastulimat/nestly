"use client"

import type { ReactNode } from "react"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { cn } from "@/lib/utils"

export type SelectOption = { value: string; label: string; icon?: ReactNode; muted?: boolean }

type Props = {
  options: SelectOption[]
  name?: string
  id?: string
  value?: string
  defaultValue?: string
  onValueChange?: (value: string) => void
  placeholder?: string
  disabled?: boolean
  invalid?: boolean
  className?: string
  "aria-label"?: string
}

/** Liste déroulante au style du thème (remplace <select>) ; compatible formulaires via `name`. */
export function SelectInput({
  options,
  placeholder = "Choisir…",
  onValueChange,
  invalid,
  className,
  id,
  ...props
}: Props) {
  const byValue = new Map(options.map((o) => [o.value, o]))
  return (
    <Select
      {...props}
      items={options.map((o) => ({ value: o.value, label: o.label }))}
      onValueChange={(v) => onValueChange?.(v ?? "")}
    >
      <SelectTrigger
        id={id}
        aria-invalid={invalid || undefined}
        aria-label={props["aria-label"]}
        className={cn(
          "bg-background hover:border-ring/60 data-popup-open:border-ring data-popup-open:ring-ring/30 h-9 w-full min-w-0 cursor-pointer px-3 data-popup-open:ring-3",
          className,
        )}
      >
        <SelectValue placeholder={placeholder}>
          {(v: string | null) => {
            const o = v == null ? undefined : byValue.get(v)
            if (!o) return <span className="text-muted-foreground">{placeholder}</span>
            return (
              <span
                className={cn(
                  "flex min-w-0 items-center gap-2 truncate",
                  o.muted && "text-muted-foreground",
                )}
              >
                {o.icon}
                <span className="truncate">{o.label}</span>
              </span>
            )
          }}
        </SelectValue>
      </SelectTrigger>
      <SelectContent alignItemWithTrigger={false} sideOffset={6} className="max-h-72 p-1">
        {options.map((o) => (
          <SelectItem
            key={o.value}
            value={o.value}
            className={cn("cursor-pointer py-2 pl-2", o.muted && "text-muted-foreground")}
          >
            <span className="flex items-center gap-2.5">
              {o.icon}
              {o.label}
            </span>
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  )
}

export const ColorDot = ({ color }: { color?: string | null }) => (
  <span
    className="size-2.5 shrink-0 rounded-full"
    style={{ backgroundColor: color ?? "#0d9488" }}
  />
)
