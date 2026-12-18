import { SignJWT, jwtVerify } from "jose"

export const SESSION_COOKIE = "nestly_session"
export const SESSION_MAX_AGE = 60 * 60 * 24 * 7 // 7 jours

function key() {
  const secret = process.env.AUTH_SECRET
  if (!secret || secret.length < 32)
    throw new Error("AUTH_SECRET manquant ou trop court (32+ caractères)")
  return new TextEncoder().encode(secret)
}

export type SessionPayload = { userId: string; sv: number }

export async function signSessionToken(payload: SessionPayload) {
  return new SignJWT({ sv: payload.sv })
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(payload.userId)
    .setIssuedAt()
    .setExpirationTime(`${SESSION_MAX_AGE}s`)
    .sign(key())
}

export async function verifySessionToken(
  token: string | undefined,
): Promise<SessionPayload | null> {
  if (!token) return null
  try {
    const { payload } = await jwtVerify(token, key(), { algorithms: ["HS256"] })
    if (!payload.sub || typeof payload.sv !== "number") return null
    return { userId: payload.sub, sv: payload.sv }
  } catch {
    return null
  }
}
