import { icons, type LucideProps } from "lucide-react"

/** Toute la bibliothèque Lucide (≈ 2 200 icônes) : ce module est lourd, ne l'importer que via lucide-lazy. */
export function LucideByName({ name, ...props }: LucideProps & { name: string }) {
  const Icon = icons[name as keyof typeof icons]
  return Icon ? <Icon {...props} /> : null
}
