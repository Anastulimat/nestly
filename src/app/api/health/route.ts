import { NextResponse } from "next/server"

/**
 * Sonde de santé pour l'hébergeur (Render). Volontairement sans accès à la base : une sonde qui
 * interroge la base garderait la base gratuite éveillée en permanence et consommerait son quota.
 */
export function GET() {
  return NextResponse.json({ status: "ok" }, { headers: { "Cache-Control": "no-store" } })
}
