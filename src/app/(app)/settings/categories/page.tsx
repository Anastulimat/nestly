import type { Metadata } from "next"
import { Pencil, Plus } from "lucide-react"
import { PageHeader } from "@/components/page-header"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { CategoryDelete } from "@/features/categories/components/category-delete"
import { CategoryDialog } from "@/features/categories/components/category-dialog"
import { CategoryIcon } from "@/lib/category-icons"
import { db } from "@/lib/db"
import { canWrite } from "@/lib/permissions"
import { requireMembership } from "@/server/auth"

export const metadata: Metadata = { title: "Catégories" }

export default async function CategoriesPage() {
  const { membership, householdId } = await requireMembership()
  const writable = canWrite(membership.role)
  const categories = await db.category.findMany({
    where: { householdId },
    include: { _count: { select: { transactions: true } } },
    orderBy: [{ type: "asc" }, { name: "asc" }],
  })
  const groups = [
    { title: "Dépenses", items: categories.filter((c) => c.type === "EXPENSE") },
    { title: "Revenus", items: categories.filter((c) => c.type === "INCOME") },
  ]
  return (
    <>
      <PageHeader
        title="Catégories"
        description="Classez vos opérations pour mieux suivre budgets et rapports."
        actions={
          writable && (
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
      <div className="grid gap-6 lg:grid-cols-2">
        {groups.map((g) => (
          <Card key={g.title}>
            <CardHeader>
              <CardTitle>{g.title}</CardTitle>
            </CardHeader>
            <CardContent className="grid gap-1">
              {g.items.length === 0 && (
                <p className="text-muted-foreground py-4 text-center text-sm">Aucune catégorie.</p>
              )}
              {g.items.map((c) => (
                <div
                  key={c.id}
                  className="hover:bg-muted/50 flex items-center gap-3 rounded-lg p-2"
                >
                  <CategoryIcon
                    name={c.icon}
                    color={c.color}
                    className="flex size-9 shrink-0 items-center justify-center rounded-lg"
                  />
                  <div className="grid flex-1 leading-tight">
                    <span className="text-sm font-medium">{c.name}</span>
                    <span className="text-muted-foreground text-xs">
                      {c._count.transactions} transaction{c._count.transactions > 1 ? "s" : ""}
                    </span>
                  </div>
                  {writable && (
                    <>
                      <CategoryDialog
                        category={{
                          id: c.id,
                          name: c.name,
                          type: c.type,
                          icon: c.icon,
                          color: c.color,
                        }}
                        trigger={
                          <Button variant="ghost" size="icon" aria-label={`Modifier ${c.name}`}>
                            <Pencil className="size-4" />
                          </Button>
                        }
                      />
                      <CategoryDelete id={c.id} name={c.name} usage={c._count.transactions} />
                    </>
                  )}
                </div>
              ))}
            </CardContent>
          </Card>
        ))}
      </div>
    </>
  )
}
