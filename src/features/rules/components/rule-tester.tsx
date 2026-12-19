"use client"

import { ArrowRight, FlaskConical } from "lucide-react"
import { useState } from "react"
import { Input } from "@/components/ui/input"
import { CategoryIcon } from "@/lib/category-icons"
import { cn } from "@/lib/utils"
import { matchRule, type Rule } from "../match"

type Cat = { id: string; name: string; icon: string | null; color: string | null }

/** Zone d'essai : tapez une description et voyez quelle catégorie serait choisie. */
export function RuleTester({ rules, categories }: { rules: Rule[]; categories: Cat[] }) {
  const [text, setText] = useState("")
  const [type, setType] = useState<"EXPENSE" | "INCOME">("EXPENSE")
  const hit = text.trim() ? matchRule(text, type, rules) : null
  const cat = hit ? categories.find((c) => c.id === hit.categoryId) : null
  return (
    <div className="bg-muted/40 grid gap-3 rounded-xl border p-4">
      <div className="flex items-center gap-2 text-sm font-medium">
        <FlaskConical className="text-primary size-4" /> Tester une description
      </div>
      <div className="flex flex-wrap gap-2">
        <Input
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Ex. : CARREFOUR MARKET 0452"
          aria-label="Description à tester"
          className="min-w-56 flex-1"
        />
        <div className="bg-muted flex rounded-lg p-1" role="radiogroup" aria-label="Type">
          {(
            [
              ["EXPENSE", "Dépense"],
              ["INCOME", "Revenu"],
            ] as const
          ).map(([v, label]) => (
            <button
              key={v}
              type="button"
              role="radio"
              aria-checked={type === v}
              onClick={() => setType(v)}
              className={cn(
                "rounded-md px-3 py-1 text-sm font-medium transition",
                type === v ? "bg-background shadow-sm" : "text-muted-foreground",
              )}
            >
              {label}
            </button>
          ))}
        </div>
      </div>
      <p
        className="text-muted-foreground flex min-h-6 flex-wrap items-center gap-2 text-sm"
        aria-live="polite"
      >
        {!text.trim() ? (
          "Le résultat s'affiche ici."
        ) : cat && hit ? (
          <>
            <ArrowRight className="size-4" />
            <CategoryIcon
              name={cat.icon}
              color={cat.color}
              className="flex size-6 items-center justify-center rounded-md [&_svg]:size-3.5"
            />
            <span className="text-foreground font-medium">{cat.name}</span>
            <span>grâce à la règle « {hit.keyword} »</span>
          </>
        ) : (
          "Aucune règle ne correspond : la transaction resterait sans catégorie."
        )}
      </p>
    </div>
  )
}
