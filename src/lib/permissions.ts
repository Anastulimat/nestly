import type { Role } from "@/generated/prisma/client"

const RANK: Record<Role, number> = { CHILD: 0, MEMBER: 1, ADMIN: 2 }

export const hasRole = (role: Role, min: Role) => RANK[role] >= RANK[min]
export const canWrite = (role: Role) => hasRole(role, "MEMBER")
export const canAdmin = (role: Role) => role === "ADMIN"

export const ROLE_LABELS: Record<Role, string> = {
  ADMIN: "Administrateur",
  MEMBER: "Membre",
  CHILD: "Enfant (lecture seule)",
}
