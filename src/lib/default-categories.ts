const BASE_CATEGORIES = [
  { type: "EXPENSE", name: "Logement", icon: "home", color: "#6366f1" },
  { type: "EXPENSE", name: "Courses", icon: "shopping-cart", color: "#22c55e" },
  { type: "EXPENSE", name: "Restaurants", icon: "utensils", color: "#f97316" },
  { type: "EXPENSE", name: "Transport", icon: "car", color: "#3b82f6" },
  { type: "EXPENSE", name: "Santé", icon: "heart-pulse", color: "#ef4444" },
  { type: "EXPENSE", name: "Enfants", icon: "baby", color: "#ec4899" },
  { type: "EXPENSE", name: "Loisirs", icon: "gamepad-2", color: "#a855f7" },
  { type: "EXPENSE", name: "Abonnements", icon: "repeat", color: "#14b8a6" },
  { type: "EXPENSE", name: "Vêtements", icon: "shirt", color: "#eab308" },
  { type: "EXPENSE", name: "Voyages", icon: "plane", color: "#06b6d4" },
  { type: "EXPENSE", name: "Impôts et taxes", icon: "landmark", color: "#64748b" },
  { type: "EXPENSE", name: "Autres dépenses", icon: "ellipsis", color: "#94a3b8" },
  { type: "INCOME", name: "Salaire", icon: "briefcase", color: "#22c55e" },
  { type: "INCOME", name: "Allocations", icon: "hand-coins", color: "#14b8a6" },
  { type: "INCOME", name: "Revenus complémentaires", icon: "trending-up", color: "#3b82f6" },
  { type: "INCOME", name: "Autres revenus", icon: "ellipsis", color: "#64748b" },
] as const

type DefaultCategory = { type: "EXPENSE" | "INCOME"; name: string; icon: string; color: string }

/**
 * Catégories de dépense proposées en un clic quand on crée un budget (si elles n'existent pas encore
 * dans le foyer). Celles marquées `core` sont aussi créées d'office pour les nouveaux foyers.
 */
export const SUGGESTED_EXPENSE_CATEGORIES = [
  { name: "Assurances", icon: "wallet", color: "#3b82f6", core: true },
  { name: "Énergie", icon: "zap", color: "#eab308", core: true },
  { name: "Téléphone et internet", icon: "wifi", color: "#06b6d4", core: true },
  { name: "Cadeaux", icon: "gift", color: "#ec4899", core: true },
  { name: "Animaux", icon: "dog", color: "#92400e", core: true },
  { name: "Éducation", icon: "graduation-cap", color: "#6366f1", core: true },
  { name: "Sport", icon: "dumbbell", color: "#22c55e", core: true },
  { name: "Carburant", icon: "fuel", color: "#f97316" },
  { name: "Transports en commun", icon: "bus", color: "#3b82f6" },
  { name: "Pharmacie", icon: "pill", color: "#ef4444" },
  { name: "Beauté et coiffure", icon: "scissors", color: "#d946ef" },
  { name: "Entretien et bricolage", icon: "wrench", color: "#64748b" },
  { name: "Cinéma et sorties", icon: "film", color: "#a855f7" },
  { name: "Livres et culture", icon: "book-open", color: "#eab308" },
  { name: "Cafés et snacks", icon: "coffee", color: "#f97316" },
  { name: "Dons", icon: "hand-coins", color: "#14b8a6" },
] as const

export const DEFAULT_CATEGORIES: readonly DefaultCategory[] = [
  ...BASE_CATEGORIES,
  ...SUGGESTED_EXPENSE_CATEGORIES.filter((c) => "core" in c).map(({ name, icon, color }) => ({
    type: "EXPENSE" as const,
    name,
    icon,
    color,
  })),
]
