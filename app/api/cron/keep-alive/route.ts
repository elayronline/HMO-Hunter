import { NextResponse } from "next/server"
import { createServiceRoleClient } from "@/lib/supabase/server"

/**
 * Cron: Supabase keep-alive
 * Schedule: 0 7 * * * (7 AM UTC daily) — see vercel.json
 *
 * The Supabase free tier pauses a project after ~7 days without API activity,
 * and a project paused for 90 days can be deleted. It paused on 2026-09-19 and
 * again by 2026-12-08, taking production down both times ("fetch failed" 500s).
 *
 * The other crons did not prevent it: they check `Bearer ${CRON_SECRET}` and
 * return 401 before touching the database, so if that secret is missing in the
 * Vercel project they never reach Supabase. This route deliberately does NOT
 * depend on it. It is public on purpose (listed in INTENTIONALLY_PUBLIC in
 * tests/api-route-auth.test.ts): it reads one id, writes nothing, and returns
 * no data — only whether the database answered.
 */
export const dynamic = "force-dynamic"

export async function GET() {
  const supabase = createServiceRoleClient()
  const { error } = await supabase.from("properties").select("id").limit(1)

  if (error) {
    console.error("[Cron KeepAlive] Supabase did not answer:", error.message)
    return NextResponse.json({ ok: false }, { status: 503, headers: { "Cache-Control": "no-store" } })
  }

  return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } })
}
