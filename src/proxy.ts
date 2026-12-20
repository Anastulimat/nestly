import { NextResponse, type NextRequest } from "next/server"
import { SESSION_COOKIE, verifySessionToken } from "@/lib/session-token"

const PUBLIC_PREFIXES = ["/login", "/register", "/invite"]
const AUTH_ONLY_PAGES = ["/login", "/register"]

// Contrôle optimiste (cookie signé). La vérification réelle (utilisateur, foyer, rôle) est faite côté serveur.
/**
 * Content-Security-Policy avec nonce (une valeur par requête). Next.js lit le nonce dans l'en-tête
 * de la requête et l'applique à ses propres scripts.
 * - scripts : uniquement ceux portant le nonce (+ ceux qu'ils chargent, via 'strict-dynamic') ;
 * - styles : 'unsafe-inline' est nécessaire (attributs style de React, balises <style> de Sonner) ;
 * - développement : 'unsafe-eval' (React) et WebSocket (rechargement à chaud).
 */
function buildCsp(nonce: string) {
  const dev = process.env.NODE_ENV !== "production"
  return [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ""}`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    `connect-src 'self'${dev ? " ws: wss:" : ""}`,
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "frame-ancestors 'none'",
    ...(dev ? [] : ["upgrade-insecure-requests"]),
  ].join("; ")
}

export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl
  const session = await verifySessionToken(request.cookies.get(SESSION_COOKIE)?.value)
  const isPublic = PUBLIC_PREFIXES.some((p) => pathname === p || pathname.startsWith(p + "/"))

  if (!session && !isPublic) {
    const url = new URL("/login", request.url)
    if (pathname !== "/") url.searchParams.set("next", pathname + search)
    return NextResponse.redirect(url)
  }
  if (session && AUTH_ONLY_PAGES.includes(pathname)) {
    return NextResponse.redirect(new URL("/dashboard", request.url))
  }

  const nonce = Buffer.from(crypto.randomUUID()).toString("base64")
  const csp = buildCsp(nonce)
  const headers = new Headers(request.headers)
  headers.set("x-nonce", nonce)
  headers.set("Content-Security-Policy", csp)
  const response = NextResponse.next({ request: { headers } })
  response.headers.set("Content-Security-Policy", csp)
  return response
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)"],
}
