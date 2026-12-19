"use client"

import { ArrowRight, Lightbulb, Pencil, Plus, Search, Sparkles, Trash2, Wand2 } from "lucide-react"
import { useActionState, useMemo, useState, useTransition } from "react"
import { ActionForm } from "@/components/action-form"
import { SelectInput } from "@/components/select-input"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import type { ActionState } from "@/lib/action"
import { CategoryIcon } from "@/lib/category-icons"
import { toast } from "@/lib/toast"
import { cn } from "@/lib/utils"
import { createRuleAction, deleteRuleAction } from "../actions"
import type { Rule } from "../match"
import type { Suggestion } from "../queries"
import { ApplyRules } from "./rule-controls"
import { RuleDialog, type RuleCategory } from "./rule-dialog"
import { RuleTester } from "./rule-tester"

type RuleRow = { id: string; keyword: string; categoryId: string }

const icon = (c: RuleCategory) => (
  <CategoryIcon
    name={c.icon}
    color={c.color}
    className="flex size-6 items-center justify-center rounded-md [&_svg]:size-3.5"
  />
)

/** Espace de travail des règles : constructeur en une phrase, liste filtrable, suggestions et test. */
export function RulesWorkspace({
  categories,
  rules,
  suggestions,
  writable,
}: {
  categories: RuleCategory[]
  rules: RuleRow[]
  suggestions: Suggestion[]
  writable: boolean
}) {
  const byId = useMemo(() => new Map(categories.map((c) => [c.id, c])), [categories])
  const [keyword, setKeyword] = useState("")
  const [categoryId, setCategoryId] = useState("")
  const [query, setQuery] = useState("")
  const [formKey, setFormKey] = useState(0)

  const [state, action, pending] = useActionState(async (prev: ActionState, fd: FormData) => {
    const r = await createRuleAction(prev, fd)
    if (r?.success) {
      toast.success(r.success, "Elle s'applique aux prochaines saisies et imports.")
      setKeyword("")
      setCategoryId("")
      setFormKey((k) => k + 1)
    }
    return r
  }, undefined)
  const [deleting, startDelete] = useTransition()

  const testerRules: Rule[] = rules.flatMap((r) => {
    const c = byId.get(r.categoryId)
    return c ? [{ keyword: r.keyword, categoryId: r.categoryId, type: c.type }] : []
  })
  const sorted = [...rules].sort((a, b) => a.keyword.localeCompare(b.keyword, "fr"))
  const q = query.trim().toLowerCase()
  const shown = q
    ? sorted.filter(
        (r) =>
          r.keyword.includes(q) ||
          (byId.get(r.categoryId)?.name.toLowerCase().includes(q) ?? false),
      )
    : sorted
  const kwErr = state?.fieldErrors?.keyword?.[0]
  const catErr = state?.fieldErrors?.categoryId?.[0]

  return (
    <div className="grid gap-6">
      {writable && (
        <section aria-label="Nouvelle règle" className="bg-card rounded-2xl border p-4 sm:p-5">
          <ActionForm
            key={formKey}
            action={action}
            className="grid items-end gap-3 lg:grid-cols-[auto_1fr_auto_1fr_auto]"
          >
            <span className="text-muted-foreground pb-2 text-sm font-medium max-lg:hidden">
              Quand la description contient
            </span>
            <div className="grid gap-1.5">
              <label htmlFor="rule-keyword" className="text-sm font-medium lg:sr-only">
                Quand la description contient
              </label>
              <Input
                id="rule-keyword"
                name="keyword"
                placeholder="ex. carrefour"
                value={keyword}
                onChange={(e) => setKeyword(e.target.value)}
                aria-invalid={!!kwErr}
                className="h-9"
              />
            </div>
            <span className="text-muted-foreground flex items-center gap-2 pb-2 text-sm font-medium max-lg:hidden">
              <ArrowRight className="size-4" /> catégorie
            </span>
            <div className="grid gap-1.5">
              <label htmlFor="categoryId" className="text-sm font-medium lg:sr-only">
                Alors la catégorie est
              </label>
              <SelectInput
                id="categoryId"
                name="categoryId"
                value={categoryId}
                onValueChange={setCategoryId}
                invalid={!!catErr}
                placeholder="Choisir une catégorie"
                options={categories.map((c) => ({
                  value: c.id,
                  label: c.type === "INCOME" ? `${c.name} · Revenu` : c.name,
                  icon: icon(c),
                }))}
              />
            </div>
            <Button type="submit" disabled={pending} className="h-9">
              <Plus className="size-4" /> {pending ? "Ajout…" : "Ajouter"}
            </Button>
          </ActionForm>
          {(kwErr || catErr || state?.error) && (
            <p role="alert" className="text-destructive mt-2 text-sm">
              {kwErr ?? catErr ?? state?.error}
            </p>
          )}
        </section>
      )}

      <div className="grid items-start gap-6 lg:grid-cols-[1.5fr_1fr]">
        <section aria-label="Vos règles" className="grid gap-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-sm font-medium">
              Vos règles <span className="text-muted-foreground font-normal">· {rules.length}</span>
            </h2>
            {writable && rules.length > 0 && <ApplyRules />}
          </div>

          {rules.length > 6 && (
            <div className="relative">
              <Search className="text-muted-foreground absolute top-1/2 left-3 size-4 -translate-y-1/2" />
              <Input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filtrer par mot-clé ou catégorie…"
                aria-label="Filtrer les règles"
                className="pl-9"
              />
            </div>
          )}

          {rules.length === 0 ? (
            <div className="grid justify-items-center gap-3 rounded-2xl border border-dashed p-10 text-center">
              <span className="bg-primary/10 text-primary flex size-12 items-center justify-center rounded-2xl">
                <Wand2 className="size-6" />
              </span>
              <div className="grid gap-1">
                <p className="font-medium">Aucune règle pour l&apos;instant</p>
                <p className="text-muted-foreground max-w-sm text-sm">
                  Saisissez un mot et une catégorie ci-dessus, ou partez d&apos;un exemple :
                </p>
              </div>
              {writable && (
                <div className="flex flex-wrap justify-center gap-2">
                  {["carrefour", "netflix", "sncf"].map((k) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => setKeyword(k)}
                      className="bg-muted hover:bg-accent rounded-full px-3 py-1 text-sm transition-colors"
                    >
                      {k}
                    </button>
                  ))}
                </div>
              )}
            </div>
          ) : shown.length === 0 ? (
            <p className="text-muted-foreground rounded-xl border border-dashed p-6 text-center text-sm">
              Aucune règle ne correspond à « {query} ».
            </p>
          ) : (
            <ul className="bg-card divide-y rounded-2xl border">
              {shown.map((r) => {
                const c = byId.get(r.categoryId)
                return (
                  <li key={r.id} className="group flex items-center gap-3 px-4 py-3">
                    <span className="text-muted-foreground hidden text-sm sm:inline">contient</span>
                    <code className="bg-muted rounded-md px-2 py-0.5 text-sm">{r.keyword}</code>
                    <ArrowRight className="text-muted-foreground size-4 shrink-0" />
                    {c && (
                      <span className="flex min-w-0 flex-1 items-center gap-2 text-sm font-medium">
                        {icon(c)}
                        <span className="truncate">{c.name}</span>
                        {c.type === "INCOME" && (
                          <span className="text-muted-foreground text-xs font-normal">Revenu</span>
                        )}
                      </span>
                    )}
                    {writable && (
                      <span className="flex shrink-0 items-center">
                        <RuleDialog
                          categories={categories}
                          rule={r}
                          trigger={
                            <Button
                              variant="ghost"
                              size="icon-sm"
                              aria-label={`Modifier la règle « ${r.keyword} »`}
                            >
                              <Pencil className="size-4" />
                            </Button>
                          }
                        />
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          disabled={deleting}
                          aria-label={`Supprimer la règle « ${r.keyword} »`}
                          onClick={() =>
                            startDelete(async () => {
                              const res = await deleteRuleAction(r.id)
                              if (res?.error) return void toast.error(res.error)
                              toast.success(
                                res?.success ?? "Règle supprimée.",
                                "Les transactions déjà classées ne changent pas.",
                              )
                            })
                          }
                        >
                          <Trash2 className="text-destructive size-4" />
                        </Button>
                      </span>
                    )}
                  </li>
                )
              })}
            </ul>
          )}
        </section>

        <aside className="grid gap-4">
          <RuleTester categories={categories} rules={testerRules} />

          {writable && suggestions.length > 0 && (
            <section aria-label="Suggestions" className="bg-card grid gap-3 rounded-2xl border p-4">
              <div>
                <h2 className="flex items-center gap-2 text-sm font-medium">
                  <Lightbulb className="size-4 text-amber-500" /> À classer
                </h2>
                <p className="text-muted-foreground text-xs">
                  Descriptions fréquentes encore sans catégorie. Un clic pour en faire une règle.
                </p>
              </div>
              <ul className="grid gap-1.5">
                {suggestions.map((s) => (
                  <li key={`${s.type}|${s.keyword}`}>
                    <button
                      type="button"
                      onClick={() => {
                        setKeyword(s.keyword)
                        document.getElementById("rule-keyword")?.focus()
                        window.scrollTo({ top: 0, behavior: "smooth" })
                      }}
                      className={cn(
                        "hover:bg-muted flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left text-sm transition-colors",
                        keyword === s.keyword && "bg-muted",
                      )}
                    >
                      <Sparkles className="text-primary size-3.5 shrink-0" />
                      <span className="min-w-0 flex-1 truncate">{s.example}</span>
                      <span className="bg-muted text-muted-foreground rounded-full px-1.5 text-xs tabular-nums">
                        ×{s.count}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </aside>
      </div>
    </div>
  )
}
