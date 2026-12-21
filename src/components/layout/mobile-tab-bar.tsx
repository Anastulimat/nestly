"use client"

import Link from "next/link"
import { usePathname } from "next/navigation"
import { Ellipsis, Landmark, LayoutDashboard, PiggyBank, Receipt } from "lucide-react"
import { useSidebar } from "@/components/ui/sidebar"
import { cn } from "@/lib/utils"
import { isActivePath } from "./nav-items"

const TABS = [
  { title: "Accueil", href: "/dashboard", icon: LayoutDashboard },
  { title: "Comptes", href: "/accounts", icon: Landmark },
  { title: "Transactions", href: "/transactions", icon: Receipt },
  { title: "Budgets", href: "/budgets", icon: PiggyBank },
]

/** Barre d'onglets fixe en bas, visible uniquement sur mobile (comme une appli native). */
export function MobileTabBar() {
  const pathname = usePathname()
  const { openMobile, setOpenMobile } = useSidebar()
  const moreActive = !TABS.some((t) => isActivePath(pathname, t.href))
  const item = "flex flex-1 flex-col items-center justify-center gap-0.5 py-2 text-[11px] font-medium"

  return (
    <nav
      style={{ viewTransitionName: "app-tabbar" }}
      aria-label="Navigation principale"
      className="bg-background/90 fixed inset-x-0 bottom-0 z-20 flex border-t pb-[env(safe-area-inset-bottom)] backdrop-blur md:hidden"
    >
      {TABS.map((tab) => {
        const active = isActivePath(pathname, tab.href)
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={active ? "page" : undefined}
            className={cn(item, active ? "text-primary" : "text-muted-foreground")}
          >
            <tab.icon className="size-6" strokeWidth={active ? 2.4 : 1.8} />
            {tab.title}
          </Link>
        )
      })}
      <button
        type="button"
        onClick={() => setOpenMobile(true)}
        aria-expanded={openMobile}
        className={cn(item, moreActive && !openMobile ? "text-primary" : "text-muted-foreground")}
      >
        <Ellipsis className="size-6" strokeWidth={1.8} />
        Plus
      </button>
    </nav>
  )
}
