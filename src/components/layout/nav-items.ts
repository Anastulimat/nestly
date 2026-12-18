import {
  Landmark,
  LayoutDashboard,
  PiggyBank,
  Receipt,
  Repeat,
  Target,
  TrendingDown,
  BarChart3,
  type LucideIcon,
} from "lucide-react"

export type NavItem = { title: string; href: string; icon: LucideIcon; description: string }
export type NavGroup = { label: string; items: NavItem[] }

export const NAV_GROUPS: NavGroup[] = [
  {
    label: "Au quotidien",
    items: [
      {
        title: "Tableau de bord",
        href: "/dashboard",
        icon: LayoutDashboard,
        description: "Vue d'ensemble de vos finances",
      },
      {
        title: "Comptes",
        href: "/accounts",
        icon: Landmark,
        description: "Vos comptes bancaires et espèces",
      },
      {
        title: "Transactions",
        href: "/transactions",
        icon: Receipt,
        description: "Revenus, dépenses et virements",
      },
    ],
  },
  {
    label: "Planifier",
    items: [
      {
        title: "Budgets",
        href: "/budgets",
        icon: PiggyBank,
        description: "Plafonds de dépenses par catégorie",
      },
      {
        title: "Objectifs d'épargne",
        href: "/goals",
        icon: Target,
        description: "Vos projets d'épargne",
      },
      {
        title: "Récurrences",
        href: "/recurring",
        icon: Repeat,
        description: "Loyer, abonnements, salaires",
      },
    ],
  },
  {
    label: "Patrimoine",
    items: [
      {
        title: "Dettes et crédits",
        href: "/debts",
        icon: TrendingDown,
        description: "Prêts et remboursements",
      },
      {
        title: "Rapports",
        href: "/reports",
        icon: BarChart3,
        description: "Analyses mensuelles et annuelles",
      },
    ],
  },
]

export const SETTINGS_ITEMS = [
  { title: "Foyer et membres", href: "/settings/household" },
  { title: "Mon profil", href: "/settings/profile" },
]

const ALL = [...NAV_GROUPS.flatMap((g) => g.items)]
export const isActivePath = (pathname: string, href: string) =>
  pathname === href || pathname.startsWith(href + "/")
export const findNavItem = (pathname: string) => ALL.find((i) => isActivePath(pathname, i.href))
