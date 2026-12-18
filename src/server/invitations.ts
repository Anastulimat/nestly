import "server-only"
import { createHash, randomBytes } from "node:crypto"
import { db } from "@/lib/db"

export const hashToken = (t: string) => createHash("sha256").update(t).digest("hex")
export const newInviteToken = () => randomBytes(32).toString("base64url")

/** Retourne l'invitation valide (non acceptée, non expirée) pour un jeton, sinon null. */
export function findValidInvitation(token: string) {
  return db.invitation.findFirst({
    where: { tokenHash: hashToken(token), acceptedAt: null, expiresAt: { gt: new Date() } },
    include: { household: { select: { id: true, name: true } } },
  })
}

/** Accepte l'invitation de façon atomique (le jeton ne sert qu'une fois). */
export async function acceptInvitation(invitationId: string, userId: string) {
  return db.$transaction(async (tx) => {
    const claimed = await tx.invitation.updateMany({
      where: { id: invitationId, acceptedAt: null, expiresAt: { gt: new Date() } },
      data: { acceptedAt: new Date() },
    })
    if (claimed.count !== 1) return null
    const inv = await tx.invitation.findUniqueOrThrow({ where: { id: invitationId } })
    await tx.membership.upsert({
      where: { userId_householdId: { userId, householdId: inv.householdId } },
      update: {},
      create: { userId, householdId: inv.householdId, role: inv.role },
    })
    return inv.householdId
  })
}
