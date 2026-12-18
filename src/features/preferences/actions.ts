"use server"

import { cookies } from "next/headers"
import { revalidatePath } from "next/cache"
import { requireUser } from "@/server/auth"
import { WIDTH_COOKIE } from "./constants"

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
