import type { Metadata } from "next"
import { Home, Mail, Settings2, Users } from "lucide-react"
import { SettingsTabs } from "@/components/settings-tabs"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { revokeInvitationAction } from "@/features/household/actions"
import { InviteForm, RenameForm } from "@/features/household/components/household-forms"
import { RemoveMember, RoleSelect } from "@/features/household/components/member-controls"
import { db } from "@/lib/db"
import { canAdmin, ROLE_LABELS } from "@/lib/permissions"
import { requireMembership } from "@/server/auth"

export const metadata: Metadata = { title: "Foyer" }

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("")

export default async function HouseholdPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const [{ membership, household, householdId, user }, raw] = await Promise.all([
    requireMembership(),
    searchParams,
  ])
  const admin = canAdmin(membership.role)
  const [members, invitations] = await Promise.all([
    db.membership.findMany({
      where: { householdId },
      include: { user: { select: { name: true, email: true } } },
      orderBy: { createdAt: "asc" },
    }),
    admin
      ? db.invitation.findMany({
          where: { householdId, acceptedAt: null, expiresAt: { gt: new Date() } },
          orderBy: { createdAt: "desc" },
        })
      : Promise.resolve([]),
  ])
  const adminCount = members.filter((m) => m.role === "ADMIN").length
  const fmt = (d: Date) => d.toLocaleDateString("fr-FR", { day: "numeric", month: "short" })

  const membersContent = (
    <ul className="divide-y rounded-xl border">
      {members.map((m) => {
        const me = m.userId === user.id
        // il faut toujours au moins un administrateur : le dernier ne peut ni changer de rôle ni partir
        const lastAdmin = m.role === "ADMIN" && adminCount === 1
        return (
          <li key={m.id} className="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3">
            <span
              aria-hidden
              className="bg-primary/10 text-primary flex size-10 shrink-0 items-center justify-center rounded-full text-sm font-semibold"
            >
              {initials(m.user.name)}
            </span>
            <div className="grid min-w-0 flex-1 basis-48 gap-0.5">
              <p className="flex items-center gap-2 truncate text-sm font-medium">
                {m.user.name}
                {me && (
                  <Badge variant="outline" className="font-normal">
                    Vous
                  </Badge>
                )}
              </p>
              <p className="text-muted-foreground truncate text-xs">{m.user.email}</p>
            </div>
            {admin ? (
              <div className="flex items-center gap-1">
                <RoleSelect id={m.id} role={m.role} name={m.user.name} disabled={lastAdmin} />
                {!me && !lastAdmin && <RemoveMember id={m.id} name={m.user.name} />}
              </div>
            ) : (
              <Badge variant="secondary">{ROLE_LABELS[m.role]}</Badge>
            )}
          </li>
        )
      })}
    </ul>
  )

  const invitationsContent = (
    <div className="grid gap-8">
      <InviteForm />
      <div className="grid gap-3">
        <h4 className="text-sm font-medium">Invitations en attente</h4>
        {invitations.length === 0 ? (
          <p className="text-muted-foreground rounded-xl border border-dashed p-4 text-center text-sm">
            Aucune invitation en attente.
          </p>
        ) : (
          <ul className="divide-y rounded-xl border">
            {invitations.map((i) => (
              <li
                key={i.id}
                className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
              >
                <div className="grid gap-0.5">
                  <p className="text-sm font-medium">{i.email}</p>
                  <p className="text-muted-foreground text-xs">
                    {ROLE_LABELS[i.role]} · expire le {fmt(i.expiresAt)}
                  </p>
                </div>
                <form action={revokeInvitationAction}>
                  <input type="hidden" name="id" value={i.id} />
                  <Button type="submit" size="sm" variant="ghost">
                    Révoquer
                  </Button>
                </form>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  )

  return (
    <div className="grid w-full gap-8">
      <header className="flex items-center gap-4">
        <span
          aria-hidden
          className="bg-primary/10 text-primary flex size-16 shrink-0 items-center justify-center rounded-full"
        >
          <Home className="size-7" />
        </span>
        <div className="grid min-w-0 gap-0.5">
          <h2 className="truncate text-xl font-semibold tracking-tight">{household.name}</h2>
          <p className="text-muted-foreground truncate text-sm">
            {members.length} membre{members.length > 1 ? "s" : ""} · vous êtes{" "}
            {ROLE_LABELS[membership.role].toLowerCase()}
          </p>
        </div>
      </header>

      <SettingsTabs
        defaultTab={typeof raw.tab === "string" ? raw.tab : undefined}
        tabs={[
          {
            value: "membres",
            label: "Membres",
            icon: Users,
            title: "Les membres du foyer",
            description: admin
              ? "Choisissez le rôle de chacun : il détermine ce que la personne peut modifier."
              : "Les personnes qui partagent ce foyer et leur rôle.",
            content: membersContent,
          },
          ...(admin
            ? [
                {
                  value: "invitations",
                  label: "Invitations",
                  icon: Mail,
                  title: "Inviter un proche",
                  description:
                    "Le lien est valable 7 jours et ne fonctionne qu'avec l'adresse e-mail indiquée.",
                  content: invitationsContent,
                },
                {
                  value: "parametres",
                  label: "Paramètres",
                  icon: Settings2,
                  title: "Paramètres du foyer",
                  description: "Le nom sous lequel votre foyer apparaît dans l'application.",
                  content: <RenameForm name={household.name} />,
                },
              ]
            : []),
        ]}
      />
    </div>
  )
}
