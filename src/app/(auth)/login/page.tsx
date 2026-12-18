import type { Metadata } from "next"
import Link from "next/link"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { LoginForm } from "@/features/auth/components/login-form"

export const metadata: Metadata = { title: "Connexion" }

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>
}) {
  const { next } = await searchParams
  return (
    <Card>
      <CardHeader>
        <CardTitle>Connexion</CardTitle>
        <CardDescription>Heureux de vous revoir.</CardDescription>
      </CardHeader>
      <CardContent className="grid gap-4">
        <LoginForm next={next} />
        <p className="text-muted-foreground text-center text-sm">
          Pas encore de compte ?{" "}
          <Link href="/register" className="text-foreground underline">
            Créer un foyer
          </Link>
        </p>
      </CardContent>
    </Card>
  )
}
