"use server"

import { z } from "zod"
import { revalidatePath } from "next/cache"
import { db } from "@/lib/db"
import { zodErrors, type ActionState } from "@/lib/action"
import { requireMembership, requireUser, setActiveHousehold } from "@/server/auth"
import { hashToken, newInviteToken } from "@/server/invitations"
import { householdSchema } from "@/features/auth/schemas"

const roleSchema = z.enum(["ADMIN", "MEMBER", "CHILD"])
const INVITE_DAYS = 7

export async function renameHouseholdAction(
  _: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { householdId } = await requireMembership("ADMIN")
  const parsed = householdSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return zodErrors(parsed.error)
  await db.household.update({ where: { id: householdId }, data: { name: parsed.data.name } })
  revalidatePath("/settings/household")
  return { success: "Foyer renommé." }
}

export async function createInvitationAction(
  _: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const { householdId, user } = await requireMembership("ADMIN")
  const parsed = z
    .object({
      email: z.string().trim().toLowerCase().pipe(z.email("Adresse e-mail invalide")),
      role: roleSchema,
    })
    .safeParse(Object.fromEntries(formData))
  if (!parsed.success) return zodErrors(parsed.error)

  const existing = await db.membership.findFirst({
    where: { householdId, user: { email: parsed.data.email } },
  })
  if (existing) return { error: "Cette personne fait déjà partie du foyer." }

  const token = newInviteToken()
  await db.invitation.create({
    data: {
      householdId,
      email: parsed.data.email,
      role: parsed.data.role,
      tokenHash: hashToken(token),
      invitedById: user.id,
      expiresAt: new Date(Date.now() + INVITE_DAYS * 86_400_000),
    },
  })
  revalidatePath("/settings/household")
  const base = process.env.APP_URL ?? "http://localhost:3000"
  // Le lien n'est affiché qu'une fois : seul son hash est conservé.
  return {
    success: `Invitation créée (valable ${INVITE_DAYS} jours). Copiez le lien ci-dessous.`,
    link: `${base}/invite/${token}`,
  }
}

export async function revokeInvitationAction(formData: FormData) {
  const { householdId } = await requireMembership("ADMIN")
  const id = z.string().parse(formData.get("id"))
  await db.invitation.deleteMany({ where: { id, householdId, acceptedAt: null } })
  revalidatePath("/settings/household")
}

async function otherAdminExists(householdId: string, excludeMembershipId: string) {
  return (
    (await db.membership.count({
      where: { householdId, role: "ADMIN", id: { not: excludeMembershipId } },
    })) > 0
  )
}

export async function updateMemberRoleAction(formData: FormData) {
  const { householdId } = await requireMembership("ADMIN")
  const id = z.string().parse(formData.get("id"))
  const role = roleSchema.parse(formData.get("role"))
  const target = await db.membership.findFirst({ where: { id, householdId } })
  if (!target) return
  if (target.role === "ADMIN" && role !== "ADMIN" && !(await otherAdminExists(householdId, id)))
    return
  await db.membership.update({ where: { id }, data: { role } })
  revalidatePath("/settings/household")
}

export async function removeMemberAction(formData: FormData) {
  const { householdId } = await requireMembership("ADMIN")
  const id = z.string().parse(formData.get("id"))
  const target = await db.membership.findFirst({ where: { id, householdId } })
  if (!target) return
  if (target.role === "ADMIN" && !(await otherAdminExists(householdId, id))) return
  await db.membership.delete({ where: { id } })
  revalidatePath("/settings/household")
}

export async function switchHouseholdAction(householdId: string) {
  const user = await requireUser()
  const membership = await db.membership.findUnique({
    where: { userId_householdId: { userId: user.id, householdId } },
    select: { householdId: true },
  })
  if (!membership) return
  await setActiveHousehold(membership.householdId)
  revalidatePath("/", "layout")
}
