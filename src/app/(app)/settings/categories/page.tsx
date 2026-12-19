import type { Metadata } from "next"
import Link from "next/link"
import { Pencil, Plus, Tags, Wand2 } from "lucide-react"
import { PageHeader } from "@/components/page-header"
import { Button } from "@/components/ui/button"
import { CategoryDelete } from "@/features/categories/components/category-delete"
import { CategoryDialog } from "@/features/categories/components/category-dialog"
import { RuleDialog } from "@/features/rules/components/rule-dialog"
import { RulesWorkspace } from "@/features/rules/components/rules-workspace"
import { getSuggestions } from "@/features/rules/queries"
import { CategoryIcon } from "@/lib/category-icons"
import { db } from "@/lib/db"
import { canWrite } from "@/lib/permissions"
import { cn } from "@/lib/utils"
import { requireMembership } from "@/server/auth"

export const metadata: Metadata = { title: "Catégories" }

export default async function CategoriesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const tab = (await searchParams).tab === "rules" ? "rules" : "categories"
  const { user, membership, householdId } = await requireMembership()
  const writable = canWrite(membership.role)

  const [categories, rules] = await Promise.all([
    db.category.findMany({
      where: { householdId },
      include: { _count: { select: { transactions: true } } },
      orderBy: [{ type: "asc" }, { name: "asc" }],
    }),
    db.categoryRule.findMany({
      where: { householdId },
      select: { id: true, keyword: true, categoryId: true },
      orderBy: { keyword: "asc" },
    }),
  ])

  const rulesByCategory = new Map<string, typeof rules>()
  for (const r of rules)
    rulesByCategory.set(r.categoryId, [...(rulesByCategory.get(r.categoryId) ?? []), r])
  const ruleCategories = categories.map((c) => ({
    id: c.id,
    name: c.name,
    type: c.type,
    icon: c.icon,
    color: c.color,
  }))
  const typeOf = new Map(categories.map((c) => [c.id, c.type]))
  const suggestions =
    tab === "rules"
      ? await getSuggestions(
          householdId,
          user.id,
          rules.map((r) => ({
            keyword: r.keyword,
            categoryId: r.categoryId,
            type: typeOf.get(r.categoryId) ?? "EXPENSE",
          })),
        )
      : []

  const tabs = [
    { key: "categories", label: "Catégories", icon: Tags, count: categories.length },
    { key: "rules", label: "Règles automatiques", icon: Wand2, count: rules.length },
  ] as const

  return (
    <>
      <PageHeader
        title="Catégories"
        description={
          tab === "categories"
            ? "Classez vos opérations pour mieux suivre budgets et rapports."
            : "Quand la description contient un mot, Nestly choisit la catégorie à votre place (saisie, import, existant). Un choix manuel l'emporte toujours."
        }
        actions={
          writable &&
          tab === "categories" && (
            <CategoryDialog
              trigger={
                <Button>
                  <Plus className="size-4" /> Nouvelle catégorie
                </Button>
              }
            />
          )
        }
      />

      <nav aria-label="Sections" className="bg-muted flex w-fit gap-1 rounded-xl p-1">
        {tabs.map((t) => (
          <Link
            key={t.key}
            href={
              t.key === "categories" ? "/settings/categories" : "/settings/categories?tab=rules"
            }
            aria-current={tab === t.key ? "page" : undefined}
            className={cn(
              "flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-medium transition",
              tab === t.key
                ? "bg-background shadow-sm"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            <t.icon className="size-4" />
            {t.label}
            <span className="bg-muted text-muted-foreground rounded-full px-1.5 text-xs tabular-nums">
              {t.count}
            </span>
          </Link>
        ))}
      </nav>

      {tab === "categories" ? (
        <div className="grid gap-8">
          {(
            [
              {
                title: "Dépenses",
                dot: "bg-red-500",
                items: categories.filter((c) => c.type === "EXPENSE"),
              },
              {
                title: "Revenus",
                dot: "bg-emerald-500",
                items: categories.filter((c) => c.type === "INCOME"),
              },
            ] as const
          ).map((g) => (
            <section key={g.title} className="grid gap-3" aria-labelledby={`g-${g.title}`}>
              <h2 id={`g-${g.title}`} className="flex items-center gap-2 text-sm font-medium">
                <span className={cn("size-2 rounded-full", g.dot)} />
                {g.title}
                <span className="text-muted-foreground font-normal">· {g.items.length}</span>
              </h2>
              {g.items.length === 0 ? (
                <p className="text-muted-foreground rounded-xl border border-dashed p-6 text-center text-sm">
                  Aucune catégorie de {g.title.toLowerCase()}.
                </p>
              ) : (
                <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                  {g.items.map((c) => {
                    const n = rulesByCategory.get(c.id)?.length ?? 0
                    return (
                      <li
                        key={c.id}
                        className="bg-card hover:border-primary/40 group focus-within:border-primary/40 flex items-center gap-3 rounded-xl border p-3 transition-colors"
                      >
                        <CategoryIcon
                          name={c.icon}
                          color={c.color}
                          className="flex size-10 shrink-0 items-center justify-center rounded-lg"
                        />
                        <div className="grid min-w-0 flex-1 leading-tight">
                          <span className="truncate text-sm font-medium">{c.name}</span>
                          <span className="text-muted-foreground text-xs">
                            {c._count.transactions} transaction
                            {c._count.transactions > 1 ? "s" : ""}
                            {n > 0 && (
                              <Link
                                href="/settings/categories?tab=rules"
                                className="text-primary ml-1.5 hover:underline"
                              >
                                · {n} règle{n > 1 ? "s" : ""}
                              </Link>
                            )}
                          </span>
                        </div>
                        {writable && (
                          <div className="flex shrink-0 items-center md:opacity-40 md:transition-opacity md:group-focus-within:opacity-100 md:group-hover:opacity-100">
                            <RuleDialog
                              categories={ruleCategories}
                              defaultCategoryId={c.id}
                              trigger={
                                <Button
                                  variant="ghost"
                                  size="icon-sm"
                                  aria-label={`Ajouter une règle automatique vers ${c.name}`}
                                  title="Ajouter une règle automatique"
                                >
                                  <Wand2 className="size-4" />
                                </Button>
                              }
                            />
                            <CategoryDialog
                              category={{
                                id: c.id,
                                name: c.name,
                                type: c.type,
                                icon: c.icon,
                                color: c.color,
                              }}
                              trigger={
                                <Button
                                  variant="ghost"
                                  size="icon-sm"
                                  aria-label={`Modifier ${c.name}`}
                                  title="Modifier"
                                >
                                  <Pencil className="size-4" />
                                </Button>
                              }
                            />
                            <CategoryDelete id={c.id} name={c.name} usage={c._count.transactions} />
                          </div>
                        )}
                      </li>
                    )
                  })}
                </ul>
              )}
            </section>
          ))}
        </div>
      ) : (
        <RulesWorkspace
          categories={ruleCategories}
          rules={rules}
          suggestions={suggestions}
          writable={writable}
        />
      )}
    </>
  )
}
