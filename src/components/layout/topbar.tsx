"use client"

import { usePathname } from "next/navigation"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import { findNavItem } from "./nav-items"
import { PrivacyToggle } from "./privacy-toggle"
import { ThemeToggle } from "./theme-toggle"
import { WidthToggle } from "./width-toggle"

const SETTINGS_TITLES: Record<string, string> = {
  "/settings/household": "Foyer et membres",
  "/settings/profile": "Mon profil",
  "/settings/categories": "Catégories",
}

export function Topbar({ fullWidth, hideAmounts }: { fullWidth: boolean; hideAmounts: boolean }) {
  const pathname = usePathname()
  const title = findNavItem(pathname)?.title ?? SETTINGS_TITLES[pathname] ?? "Nestly"
  return (
    <header style={{ viewTransitionName: "app-topbar" }} className="bg-background/80 sticky top-0 z-10 flex h-[calc(3.5rem+env(safe-area-inset-top))] shrink-0 items-center gap-2 border-b px-4 pt-[env(safe-area-inset-top)] backdrop-blur">
      <SidebarTrigger className="-ml-1" />
      <Separator orientation="vertical" className="mx-1 h-4 self-center" />
      <span className="text-sm font-medium">{title}</span>
      <div className="ml-auto flex items-center gap-1">
        <PrivacyToggle hidden={hideAmounts} />
        <WidthToggle fullWidth={fullWidth} />
        <ThemeToggle />
      </div>
    </header>
  )
}
