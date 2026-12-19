import type { Metadata } from "next"
import { cookies } from "next/headers"
import { Palette, ShieldCheck, UserRound } from "lucide-react"
import { SettingsTabs } from "@/components/settings-tabs"
import { PasswordForm, ProfileForm } from "@/features/auth/components/profile-forms"
import { AppearanceSettings } from "@/features/preferences/components/appearance-settings"
import { WIDTH_COOKIE } from "@/features/preferences/constants"
import { ROLE_LABELS } from "@/lib/permissions"
import { getActiveMembership, requireUser } from "@/server/auth"

export const metadata: Metadata = { title: "Profil" }

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("")

export default async function ProfilePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}) {
  const [user, membership, jar, raw] = await Promise.all([
    requireUser(),
    getActiveMembership(),
    cookies(),
    searchParams,
  ])
  const fullWidth = jar.get(WIDTH_COOKIE)?.value === "full"

  return (
    <div className="grid w-full gap-8">
      <header className="flex items-center gap-4">
        <span
          aria-hidden
          className="bg-primary/10 text-primary flex size-16 shrink-0 items-center justify-center rounded-full text-xl font-semibold"
        >
          {initials(user.name)}
        </span>
        <div className="grid min-w-0 gap-0.5">
          <h2 className="truncate text-xl font-semibold tracking-tight">{user.name}</h2>
          <p className="text-muted-foreground truncate text-sm">{user.email}</p>
          {membership && (
            <p className="text-muted-foreground truncate text-sm">
              {ROLE_LABELS[membership.role]} · {membership.household.name}
            </p>
          )}
        </div>
      </header>

      <SettingsTabs
        defaultTab={typeof raw.tab === "string" ? raw.tab : undefined}
        tabs={[
          {
            value: "profil",
            label: "Profil",
            icon: UserRound,
            title: "Vos informations",
            description: "Comment souhaitez-vous apparaître auprès des membres de votre foyer ?",
            content: <ProfileForm name={user.name} email={user.email} />,
          },
          {
            value: "apparence",
            label: "Apparence",
            icon: Palette,
            title: "Une application à votre goût",
            description:
              "Choisissez l'ambiance qui vous met à l'aise. Ces réglages sont enregistrés sur cet appareil.",
            content: <AppearanceSettings fullWidth={fullWidth} />,
          },
          {
            value: "securite",
            label: "Sécurité",
            icon: ShieldCheck,
            title: "Votre mot de passe",
            description:
              "Choisissez-en un nouveau pour protéger votre compte. Vos autres appareils seront déconnectés.",
            content: <PasswordForm />,
          },
        ]}
      />
    </div>
  )
}
