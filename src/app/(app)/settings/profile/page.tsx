import type { Metadata } from "next"
import { cookies } from "next/headers"
import { Palette, ShieldCheck, UserRound } from "lucide-react"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { PasswordForm, ProfileForm } from "@/features/auth/components/profile-forms"
import { AppearanceSettings } from "@/features/preferences/components/appearance-settings"
import { WIDTH_COOKIE } from "@/features/preferences/constants"
import { ROLE_LABELS } from "@/lib/permissions"
import { getActiveMembership, requireUser } from "@/server/auth"

export const metadata: Metadata = { title: "Profil" }

const TABS = ["profil", "apparence", "securite"] as const

const initials = (name: string) =>
  name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]!.toUpperCase())
    .join("")

function Intro({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="mb-6 grid gap-1">
      <h3 className="text-lg font-semibold tracking-tight">{title}</h3>
      <p className="text-muted-foreground text-sm">{children}</p>
    </div>
  )
}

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
  const tab = TABS.find((t) => t === raw.tab) ?? "profil"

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

      <Tabs
        defaultValue={tab}
        orientation="vertical"
        className="flex-col gap-8 md:flex-row md:items-start"
      >
        <div className="md:w-52 md:shrink-0">
          <TabsList
            variant="line"
            className="w-full gap-1 p-0 max-md:flex-row! md:flex-col md:items-stretch"
          >
            {[
              { value: "profil", label: "Profil", icon: UserRound },
              { value: "apparence", label: "Apparence", icon: Palette },
              { value: "securite", label: "Sécurité", icon: ShieldCheck },
            ].map(({ value, label, icon: Icon }) => (
              <TabsTrigger
                key={value}
                value={value}
                className="data-active:bg-muted! h-9 justify-start gap-2 rounded-lg px-3 after:hidden"
              >
                <Icon /> {label}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>

        <div className="bg-card min-w-0 flex-1 rounded-2xl border p-6 md:p-8">
          <TabsContent value="profil">
            <Intro title="Vos informations">
              Comment souhaitez-vous apparaître auprès des membres de votre foyer ?
            </Intro>
            <div>
              <ProfileForm name={user.name} email={user.email} />
            </div>
          </TabsContent>

          <TabsContent value="apparence">
            <Intro title="Une application à votre goût">
              Choisissez l&apos;ambiance qui vous met à l&apos;aise. Ces réglages sont enregistrés
              sur cet appareil.
            </Intro>
            <AppearanceSettings fullWidth={fullWidth} />
          </TabsContent>

          <TabsContent value="securite">
            <Intro title="Votre mot de passe">
              Choisissez-en un nouveau pour protéger votre compte. Vos autres appareils seront
              déconnectés.
            </Intro>
            <div>
              <PasswordForm />
            </div>
          </TabsContent>
        </div>
      </Tabs>
    </div>
  )
}
