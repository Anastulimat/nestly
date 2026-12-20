"use server"

import { hash, verify } from "@node-rs/argon2"
import { revalidatePath } from "next/cache"
import { redirect } from "next/navigation"
import { db } from "@/lib/db"
import { safeNext, zodErrors, type ActionState } from "@/lib/action"
import { createSession, destroySession } from "@/server/session"
import { getCurrentUser, requireUser, setActiveHousehold } from "@/server/auth"
import { createHouseholdFor } from "@/server/household"
import { acceptInvitation, findValidInvitation } from "@/server/invitations"
import {
  changePasswordSchema,
  householdSchema,
  loginSchema,
  profileSchema,
  registerSchema,
} from "./schemas"

const MAX_FAILED = 5
const LOCK_MINUTES = 15
const GENERIC_LOGIN_ERROR = "E-mail ou mot de passe incorrect."
// Hash factice pour garder un temps de réponse constant si l'e-mail n'existe pas.
const DUMMY_HASH =
  "$argon2id$v=19$m=19456,t=2,p=1$c29tZXNhbHRzb21lc2FsdA$Z6B0bC5kq0Wm2l2m2Nn9o1lWQ9mYb6yQ8xQ0m5y0b8o"

export async function loginAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const parsed = loginSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return zodErrors(parsed.error)
  const { email, password } = parsed.data

  const user = await db.user.findUnique({ where: { email } })
  if (user?.lockedUntil && user.lockedUntil > new Date()) {
    return { error: "Compte temporairement verrouillé. Réessayez dans quelques minutes." }
  }
  const ok = await verify(user?.passwordHash ?? DUMMY_HASH, password).catch(() => false)
  if (!user || !ok) {
    if (user) {
      const failed = user.failedLogins + 1
      await db.user.update({
        where: { id: user.id },
        data:
          failed >= MAX_FAILED
            ? { failedLogins: 0, lockedUntil: new Date(Date.now() + LOCK_MINUTES * 60_000) }
            : { failedLogins: failed },
      })
    }
    return { error: GENERIC_LOGIN_ERROR }
  }
  if (user.failedLogins || user.lockedUntil) {
    await db.user.update({ where: { id: user.id }, data: { failedLogins: 0, lockedUntil: null } })
  }
  await createSession(user.id, user.sessionVersion)
  redirect(safeNext(formData.get("next")))
}

export async function registerAction(_: ActionState, formData: FormData): Promise<ActionState> {
  const raw = Object.fromEntries(formData)
  const inviteToken = typeof raw.invite === "string" && raw.invite ? raw.invite : null
  const parsed = registerSchema.safeParse(raw)
  if (!parsed.success) return zodErrors(parsed.error)
  const { name, email, password } = parsed.data

  const invitation = inviteToken ? await findValidInvitation(inviteToken) : null
  if (inviteToken && (!invitation || invitation.email !== email)) {
    return { error: "Invitation invalide, expirée ou destinée à une autre adresse e-mail." }
  }
  if (!invitation && !parsed.data.householdName) {
    return {
      error: "Corrigez les champs en erreur.",
      fieldErrors: { householdName: ["Nom du foyer requis"] },
    }
  }
  if (await db.user.findUnique({ where: { email }, select: { id: true } })) {
    return { error: "Impossible de créer ce compte avec cette adresse e-mail." }
  }

  const user = await db.user.create({ data: { name, email, passwordHash: await hash(password) } })
  if (invitation) await acceptInvitation(invitation.id, user.id)
  else await createHouseholdFor(user.id, parsed.data.householdName!)

  await createSession(user.id, user.sessionVersion)
  redirect("/dashboard")
}

export async function logoutAction() {
  // Le jeton est sans état : on incrémente la version pour qu'un cookie copié ne serve plus.
  // (les autres appareils sont aussi déconnectés)
  const user = await getCurrentUser()
  if (user)
    await db.user.update({ where: { id: user.id }, data: { sessionVersion: { increment: 1 } } })
  await destroySession()
  redirect("/login")
}

export async function createHouseholdAction(
  _: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser()
  const parsed = householdSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return zodErrors(parsed.error)
  const household = await createHouseholdFor(user.id, parsed.data.name)
  await setActiveHousehold(household.id)
  redirect("/dashboard")
}

export async function acceptInvitationAction(token: string) {
  const user = await requireUser()
  const invitation = await findValidInvitation(token)
  if (!invitation || invitation.email !== user.email)
    redirect(`/invite/${encodeURIComponent(token)}?error=1`)
  const householdId = await acceptInvitation(invitation.id, user.id)
  if (!householdId) redirect(`/invite/${encodeURIComponent(token)}?error=1`)
  await setActiveHousehold(householdId)
  redirect("/dashboard")
}

export async function updateProfileAction(
  _: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser()
  const parsed = profileSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return zodErrors(parsed.error)
  await db.user.update({ where: { id: user.id }, data: { name: parsed.data.name } })
  // le nom apparaît dans la barre latérale et les listes de membres : on rafraîchit toutes les pages
  revalidatePath("/", "layout")
  return { success: "Profil mis à jour." }
}

export async function changePasswordAction(
  _: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const user = await requireUser()
  const parsed = changePasswordSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return zodErrors(parsed.error)
  const row = await db.user.findUniqueOrThrow({ where: { id: user.id } })
  if (!(await verify(row.passwordHash, parsed.data.currentPassword).catch(() => false))) {
    return {
      error: "Mot de passe actuel incorrect.",
      fieldErrors: { currentPassword: ["Incorrect"] },
    }
  }
  // Incrémenter la version invalide toutes les autres sessions.
  const updated = await db.user.update({
    where: { id: user.id },
    data: { passwordHash: await hash(parsed.data.newPassword), sessionVersion: { increment: 1 } },
  })
  await createSession(updated.id, updated.sessionVersion)
  return { success: "Mot de passe modifié. Les autres appareils ont été déconnectés." }
}
