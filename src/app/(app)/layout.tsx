import { cookies } from "next/headers"
import { AppSidebar } from "@/components/layout/app-sidebar"
import { MobileTabBar } from "@/components/layout/mobile-tab-bar"
import { Topbar } from "@/components/layout/topbar"
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar"
import { db } from "@/lib/db"
import { ROLE_LABELS } from "@/lib/permissions"
import { PRIVACY_COOKIE, WIDTH_COOKIE } from "@/features/preferences/constants"
import { cn } from "@/lib/utils"
import { requireMembership } from "@/server/auth"

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { user, membership, household } = await requireMembership()
  const [jar, memberships] = await Promise.all([
    cookies(),
    db.membership.findMany({
      where: { userId: user.id },
      select: { household: { select: { id: true, name: true } } },
      orderBy: { createdAt: "asc" },
    }),
  ])
  const fullWidth = jar.get(WIDTH_COOKIE)?.value === "full"
  const hideAmounts = jar.get(PRIVACY_COOKIE)?.value === "on"
  const defaultOpen = jar.get("sidebar_state")?.value !== "false"

  return (
    <SidebarProvider defaultOpen={defaultOpen}>
      <AppSidebar
        household={{ id: household.id, name: household.name }}
        households={memberships.map((m) => m.household)}
        user={{ name: user.name, email: user.email }}
        roleLabel={ROLE_LABELS[membership.role]}
      />
      <SidebarInset className="min-w-0">
        <Topbar fullWidth={fullWidth} hideAmounts={hideAmounts} />
        <div
          className={cn(
            "mx-auto flex w-full min-w-0 flex-1 flex-col gap-6 p-4 pb-[calc(5rem+env(safe-area-inset-bottom))] transition-[max-width] duration-300 ease-in-out motion-reduce:transition-none md:p-8 md:pb-8",
            fullWidth ? "max-w-full" : "max-w-6xl",
          )}
        >
          {children}
        </div>
      </SidebarInset>
      <MobileTabBar />
    </SidebarProvider>
  )
}
