import type { Metadata } from "next"
import { db } from "@/lib/db"
import { canAdmin, ROLE_LABELS } from "@/lib/permissions"
import { SelectInput } from "@/components/select-input"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { InviteForm, RenameForm } from "@/features/household/components/household-forms"
import {
  removeMemberAction,
  revokeInvitationAction,
  updateMemberRoleAction,
} from "@/features/household/actions"
import { requireMembership } from "@/server/auth"

export const metadata: Metadata = { title: "Foyer" }

export default async function HouseholdPage() {
  const { membership, household, householdId, user } = await requireMembership()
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

  return (
    <div className="grid max-w-2xl gap-6">
      <Card>
        <CardHeader>
          <CardTitle>{household.name}</CardTitle>
          <CardDescription>Membres et droits d&apos;accès.</CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3">
          {members.map((m) => (
            <div
              key={m.id}
              className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3"
            >
              <div>
                <p className="font-medium">
                  {m.user.name}{" "}
                  {m.userId === user.id && (
                    <span className="text-muted-foreground text-xs">(vous)</span>
                  )}
                </p>
                <p className="text-muted-foreground text-sm">{m.user.email}</p>
              </div>
              {admin ? (
                <div className="flex items-center gap-2">
                  <form action={updateMemberRoleAction} className="flex items-center gap-2">
                    <input type="hidden" name="id" value={m.id} />
                    <SelectInput
                      name="role"
                      defaultValue={m.role}
                      aria-label="Rôle"
                      className="h-8 w-52"
                      options={(["ADMIN", "MEMBER", "CHILD"] as const).map((r) => ({
                        value: r,
                        label: ROLE_LABELS[r],
                      }))}
                    />
                    <Button type="submit" size="sm" variant="outline">
                      OK
                    </Button>
                  </form>
                  <form action={removeMemberAction}>
                    <input type="hidden" name="id" value={m.id} />
                    <Button type="submit" size="sm" variant="destructive">
                      Retirer
                    </Button>
                  </form>
                </div>
              ) : (
                <Badge variant="secondary">{ROLE_LABELS[m.role]}</Badge>
              )}
            </div>
          ))}
        </CardContent>
      </Card>

      {admin && (
        <>
          <Card>
            <CardHeader>
              <CardTitle>Inviter un proche</CardTitle>
              <CardDescription>
                Le lien est valable 7 jours et ne fonctionne qu&apos;avec l&apos;e-mail indiqué.
              </CardDescription>
            </CardHeader>
            <CardContent className="grid gap-4">
              <InviteForm />
              {invitations.length > 0 && (
                <div className="grid gap-2">
                  <p className="text-sm font-medium">Invitations en attente</p>
                  {invitations.map((i) => (
                    <form
                      key={i.id}
                      action={revokeInvitationAction}
                      className="flex items-center justify-between rounded-lg border p-2 text-sm"
                    >
                      <input type="hidden" name="id" value={i.id} />
                      <span>
                        {i.email} · {ROLE_LABELS[i.role]}
                      </span>
                      <Button type="submit" size="sm" variant="ghost">
                        Révoquer
                      </Button>
                    </form>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Paramètres du foyer</CardTitle>
            </CardHeader>
            <CardContent>
              <RenameForm name={household.name} />
            </CardContent>
          </Card>
        </>
      )}
    </div>
  )
}
