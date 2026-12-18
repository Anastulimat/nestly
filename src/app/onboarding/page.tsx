import type { Metadata } from "next"
import { redirect } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { CreateHouseholdForm } from "@/features/household/components/create-household-form"
import { getActiveMembership, requireUser } from "@/server/auth"

export const metadata: Metadata = { title: "Créer un foyer" }

export default async function OnboardingPage() {
  await requireUser()
  if (await getActiveMembership()) redirect("/dashboard")
  return (
    <main className="flex flex-1 items-center justify-center p-4">
      <Card className="w-full max-w-sm">
        <CardHeader>
          <CardTitle>Créez votre foyer</CardTitle>
          <CardDescription>Vous n&apos;appartenez à aucun foyer pour le moment.</CardDescription>
        </CardHeader>
        <CardContent>
          <CreateHouseholdForm />
        </CardContent>
      </Card>
    </main>
  )
}
