"use server"

import { cookies } from "next/headers"
import { revalidatePath } from "next/cache"
import { requireUser } from "@/server/auth"
import { PRIVACY_COOKIE, TX_VIEW_COOKIE, WIDTH_COOKIE } from "./constants"

export async function setContentWidthAction(width: "full" | "boxed") {
  await requireUser()
  ;(await cookies()).set(WIDTH_COOKIE, width === "full" ? "full" : "boxed", {
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  })
  revalidatePath("/", "layout")
}

/** Mémorise l'affichage de la page Transactions (regroupé par jour ou liste simple). */
export async function setTransactionsViewAction(view: "day" | "list") {
  await requireUser()
  ;(await cookies()).set(TX_VIEW_COOKIE, view === "day" ? "day" : "list", {
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  })
  revalidatePath("/transactions")
}

/** Mode confidentialité : floute les montants affichés. */
export async function setPrivacyModeAction(on: boolean) {
  await requireUser()
  ;(await cookies()).set(PRIVACY_COOKIE, on ? "on" : "off", {
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  })
  revalidatePath("/", "layout")
}
