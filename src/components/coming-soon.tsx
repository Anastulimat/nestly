import { Hammer } from "lucide-react"
import { EmptyState } from "@/components/empty-state"
import { PageHeader } from "@/components/page-header"
import { NAV_GROUPS } from "@/components/layout/nav-items"

export function ComingSoon({ href }: { href: string }) {
  const item = NAV_GROUPS.flatMap((g) => g.items).find((i) => i.href === href)!
  return (
    <div className="grid gap-6">
      <PageHeader title={item.title} description={item.description} />
      <EmptyState
        icon={item.icon ?? Hammer}
        title="Bientôt disponible"
        description="Cette section est en cours de développement."
      />
    </div>
  )
}
