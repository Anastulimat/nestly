import type { Metadata } from "next"
import Link from "next/link"
import { ArrowLeft, Landmark } from "lucide-react"
import { EmptyState } from "@/components/empty-state"
import { PageHeader } from "@/components/page-header"
import { buttonVariants } from "@/components/ui/button"
import { visibleAccountsWhere } from "@/features/accounts/queries"
import { ImportWizard } from "@/features/import/components/import-wizard"
import { db } from "@/lib/db"
import { requireMembership } from "@/server/auth"

export const metadata: Metadata = { title: "Importer des transactions" }

export default async function ImportPage() {
  // lecture seule (enfant) : redirigé vers le tableau de bord
  const { user, household, householdId } = await requireMembership("MEMBER")
  const accounts = await db.account.findMany({
    where: { isArchived: false, ...visibleAccountsWhere(householdId, user.id) },
    select: { id: true, name: true, color: true },
    orderBy: { createdAt: "asc" },
  })

  return (
    <>
      <Link
        href="/transactions"
        className="text-muted-foreground hover:text-foreground flex w-fit items-center gap-1 text-sm"
      >
        <ArrowLeft className="size-4" /> Transactions
      </Link>
      <PageHeader
        title="Importer des transactions"
        description="Importez l'export CSV de votre banque : colonnes devinées, doublons détectés, rien n'est écrit avant votre validation."
      />
      {accounts.length === 0 ? (
        <EmptyState
          icon={Landmark}
          title="Aucun compte"
          description="Créez d'abord le compte qui recevra les transactions importées."
          action={
            <Link href="/accounts" className={buttonVariants()}>
              Créer un compte
            </Link>
          }
        />
      ) : (
        <ImportWizard accounts={accounts} currency={household.currency} />
      )}
    </>
  )
}
