"use client"

import { Check, ChevronsUpDown, Home } from "lucide-react"
import Link from "next/link"
import { useTransition } from "react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from "@/components/ui/sidebar"
import { switchHouseholdAction } from "@/features/household/actions"

type Props = { current: { id: string; name: string }; households: { id: string; name: string }[] }

const LOGO_CLASS =
  "bg-primary text-primary-foreground flex size-8 shrink-0 items-center justify-center rounded-lg"

export function HouseholdSwitcher({ current, households }: Props) {
  const [pending, start] = useTransition()
  const { setOpenMobile } = useSidebar()
  const multiple = households.length > 1
  const goHome = () => setOpenMobile(false)

  const label = (
    <div className="grid flex-1 text-left leading-tight">
      <span className="truncate text-sm font-semibold">Nestly</span>
      <span className="text-muted-foreground truncate text-xs">{current.name}</span>
    </div>
  )

  // un seul foyer : tout le bloc (logo, nom) est un lien vers l'accueil
  if (!multiple)
    return (
      <SidebarMenu>
        <SidebarMenuItem>
          <SidebarMenuButton
            size="lg"
            tooltip="Accueil"
            render={<Link href="/dashboard" onClick={goHome} aria-label="Nestly, accueil" />}
          >
            <div className={LOGO_CLASS}>
              <Home className="size-4" />
            </div>
            {label}
          </SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarMenu>
    )

  // plusieurs foyers : le logo mène à l'accueil, le reste ouvre le sélecteur de foyer
  return (
    <SidebarMenu>
      <SidebarMenuItem className="flex items-center gap-1">
        <Link
          href="/dashboard"
          onClick={goHome}
          aria-label="Nestly, accueil"
          title="Accueil"
          className="hover:bg-sidebar-accent focus-visible:ring-sidebar-ring shrink-0 rounded-lg p-2 outline-none focus-visible:ring-2"
        >
          <div className={LOGO_CLASS}>
            <Home className="size-4" />
          </div>
        </Link>
        <DropdownMenu>
          <DropdownMenuTrigger
            render={
              <SidebarMenuButton
                size="lg"
                className="data-popup-open:bg-sidebar-accent min-w-0 flex-1 group-data-[collapsible=icon]:hidden"
              >
                {label}
                <ChevronsUpDown className="size-4 opacity-60" />
              </SidebarMenuButton>
            }
          />
          <DropdownMenuContent align="start" className="w-60">
            <DropdownMenuGroup>
              <DropdownMenuLabel>Vos foyers</DropdownMenuLabel>
              {households.map((h) => (
                <DropdownMenuItem
                  key={h.id}
                  disabled={pending}
                  onClick={() => start(() => switchHouseholdAction(h.id))}
                >
                  <span className="flex-1 truncate">{h.name}</span>
                  {h.id === current.id && <Check className="size-4" />}
                </DropdownMenuItem>
              ))}
            </DropdownMenuGroup>
          </DropdownMenuContent>
        </DropdownMenu>
      </SidebarMenuItem>
    </SidebarMenu>
  )
}
