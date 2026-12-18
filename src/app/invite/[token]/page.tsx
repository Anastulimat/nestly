import type { Metadata } from "next"
import Link from "next/link"
import { db } from "@/lib/db"
import { Button, buttonVariants } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { RegisterForm } from "@/features/auth/components/register-form"
import { acceptInvitationAction } from "@/features/auth/actions"
import { getCurrentUser } from "@/server/auth"
import { findValidInvitation } from "@/server/invitations"

export const metadata: Metadata = { title: "Invitation", robots: { index: false } }

export default async function InvitePage({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>
  searchParams: Promise<{ error?: string }>
}) {
  const { token } = await params
  const { error } = await searchParams
  const [invitation, user] = await Promise.all([findValidInvitation(token), getCurrentUser()])

  const shell = (children: React.ReactNode) => (
    <main className="from-primary/10 via-background to-background flex flex-1 items-center justify-center bg-gradient-to-br p-4">
      <Card className="w-full max-w-sm">{children}</Card>
    </main>
  )

  if (!invitation) {
    return shell(
      <CardHeader>
        <CardTitle>Invitation invalide</CardTitle>
        <CardDescription>
          Ce lien est expiré ou a déjà été utilisé. Demandez-en un nouveau à l&apos;administrateur
          du foyer.
        </CardDescription>
      </CardHeader>,
    )
  }

  const hasAccount = !!(await db.user.findUnique({
    where: { email: invitation.email },
    select: { id: true },
  }))
  const nextUrl = encodeURIComponent(`/invite/${token}`)

  return shell(
    <>
      <CardHeader>
        <CardTitle>Rejoindre « {invitation.household.name} »</CardTitle>
        <CardDescription>Invitation pour {invitation.email}</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4">
        {error && (
          <p role="alert" className="text-destructive text-sm">
            Impossible d&apos;accepter : connectez-vous avec l&apos;adresse invitée.
          </p>
        )}
        {user ? (
          user.email === invitation.email ? (
            <form action={acceptInvitationAction.bind(null, token)}>
              <Button type="submit" className="w-full">
                Accepter l&apos;invitation
              </Button>
            </form>
          ) : (
            <p className="text-sm">
              Vous êtes connecté avec une autre adresse ({user.email}). Déconnectez-vous puis
              utilisez {invitation.email}.
            </p>
          )
        ) : hasAccount ? (
          <Link href={`/login?next=${nextUrl}`} className={buttonVariants({ className: "w-full" })}>
            Se connecter pour accepter
          </Link>
        ) : (
          <RegisterForm
            invite={token}
            email={invitation.email}
            householdName={invitation.household.name}
          />
        )}
      </CardContent>
    </>,
  )
}
