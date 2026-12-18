import "server-only"
import { cookies } from "next/headers"
import {
  SESSION_COOKIE,
  SESSION_MAX_AGE,
  signSessionToken,
  verifySessionToken,
} from "@/lib/session-token"

export async function createSession(userId: string, sv: number) {
  const token = await signSessionToken({ userId, sv })
  const jar = await cookies()
  jar.set(SESSION_COOKIE, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_MAX_AGE,
  })
}

export async function readSession() {
  const jar = await cookies()
  return verifySessionToken(jar.get(SESSION_COOKIE)?.value)
}

export async function destroySession() {
  const jar = await cookies()
  jar.delete(SESSION_COOKIE)
  jar.delete("nestly_hh")
}
