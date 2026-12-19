import { timingSafeEqual } from "node:crypto"
import { NextResponse } from "next/server"
import { generateDue } from "@/server/recurring"

/**
 * Déclencheur pour un planificateur externe (cron, Planificateur de tâches Windows, CI…) :
 *   curl -X POST -H "Authorization: Bearer $CRON_SECRET" http://localhost:3000/api/cron/recurring
 *
 * Facultatif : les transactions échues sont aussi créées à la première visite de chaque foyer.
 * Sur Vercel, `vercel.json` déclenche la même route en GET (avec `Authorization: Bearer $CRON_SECRET`).
 * Désactivé (404) tant que `CRON_SECRET` n'est pas défini.
 */
async function handle(request: Request) {
  const secret = process.env.CRON_SECRET
  if (!secret || secret.length < 16) return new NextResponse(null, { status: 404 })

  const given = Buffer.from(request.headers.get("authorization") ?? "")
  const expected = Buffer.from(`Bearer ${secret}`)
  if (given.length !== expected.length || !timingSafeEqual(given, expected))
    return new NextResponse(null, { status: 401 })

  const result = await generateDue()
  return NextResponse.json(result)
}

export const POST = handle
export const GET = handle
