"use client"

import { Check, ChevronsUpDown, Home } from "lucide-react"
import { useTransition } from "react"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import { SidebarMenu, SidebarMenuButton, SidebarMenuItem } from "@/components/ui/sidebar"
import { switchHouseholdAction } from "@/features/household/actions"

type Props = { current: { id: string; name: string }; households: { id: string; name: string }[] }

export function HouseholdSwitcher({ current, households }: Props) {
  const [pending, start] = useTransition()
  const multiple = households.length > 1

  const button = (
    <SidebarMenuButton
      size="lg"
      className={multiple ? "data-popup-open:bg-sidebar-accent" : "pointer-events-none"}
      tabIndex={multiple ? 0 : -1}
    >
      <div className="bg-primary text-primary-foreground flex size-8 shrink-0 items-center justify-center rounded-lg">
        <Home className="size-4" />
      </div>
      <div className="grid flex-1 text-left leading-tight">
        <span className="truncate text-sm font-semibold">Nestly</span>
        <span className="text-muted-foreground truncate text-xs">{current.name}</span>
      </div>
      {multiple && <ChevronsUpDown className="size-4 opacity-60" />}
    </SidebarMenuButton>
  )

  return (
    <SidebarMenu>
      <SidebarMenuItem>
        {multiple ? (
          <DropdownMenu>
            <DropdownMenuTrigger render={button} />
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
        ) : (
          button
        )}
      </SidebarMenuItem>
    </SidebarMenu>
  )
}
