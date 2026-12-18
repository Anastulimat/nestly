import {
  Baby,
  Bike,
  BookOpen,
  Briefcase,
  Bus,
  Car,
  Coffee,
  Dog,
  Dumbbell,
  Ellipsis,
  Film,
  Fuel,
  Gamepad2,
  Gift,
  GraduationCap,
  HandCoins,
  HeartPulse,
  Home,
  Landmark,
  Music,
  Pill,
  PiggyBank,
  Plane,
  Repeat,
  Scissors,
  Shirt,
  ShoppingCart,
  Smartphone,
  Tag,
  TrendingUp,
  Utensils,
  Wallet,
  Wifi,
  Zap,
  Wrench,
  type LucideIcon,
} from "lucide-react"

export const CATEGORY_ICONS: Record<string, LucideIcon> = {
  home: Home,
  "shopping-cart": ShoppingCart,
  utensils: Utensils,
  car: Car,
  "heart-pulse": HeartPulse,
  baby: Baby,
  "gamepad-2": Gamepad2,
  repeat: Repeat,
  shirt: Shirt,
  plane: Plane,
  landmark: Landmark,
  ellipsis: Ellipsis,
  briefcase: Briefcase,
  "hand-coins": HandCoins,
  "trending-up": TrendingUp,
  gift: Gift,
  "graduation-cap": GraduationCap,
  dog: Dog,
  wrench: Wrench,
  fuel: Fuel,
  wifi: Wifi,
  smartphone: Smartphone,
  "book-open": BookOpen,
  dumbbell: Dumbbell,
  coffee: Coffee,
  "piggy-bank": PiggyBank,
  wallet: Wallet,
  bus: Bus,
  bike: Bike,
  pill: Pill,
  film: Film,
  music: Music,
  zap: Zap,
  scissors: Scissors,
  tag: Tag,
}

export const COLOR_NAMES: Record<string, string> = {
  "#ef4444": "Rouge",
  "#f97316": "Orange",
  "#eab308": "Jaune",
  "#84cc16": "Citron vert",
  "#22c55e": "Vert",
  "#14b8a6": "Turquoise",
  "#06b6d4": "Cyan",
  "#3b82f6": "Bleu",
  "#6366f1": "Indigo",
  "#a855f7": "Violet",
  "#d946ef": "Fuchsia",
  "#ec4899": "Rose",
  "#92400e": "Marron",
  "#64748b": "Ardoise",
  "#94a3b8": "Gris",
  "#1e293b": "Anthracite",
}

export const CATEGORY_COLORS = Object.keys(COLOR_NAMES)

export function CategoryIcon({
  name,
  color,
  className,
}: {
  name?: string | null
  color?: string | null
  className?: string
}) {
  const Icon = (name && CATEGORY_ICONS[name]) || Tag
  const tint = color ?? "#64748b"
  return (
    <span
      className={className ?? "flex size-8 shrink-0 items-center justify-center rounded-lg"}
      style={{ backgroundColor: `${tint}22`, color: tint }}
    >
      <Icon className="size-4" />
    </span>
  )
}
