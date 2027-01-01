import { timingSafeEqual } from 'node:crypto'
import { NextResponse } from 'next/server'
import { claimSyncRun, syncResults } from '@/lib/sync/results'

export const dynamic = 'force-dynamic'
export const maxDuration = 300

function isAuthorized(request: Request) {
  const secret = process.env.CRON_SECRET
  if (!secret) return false
  const expected = Buffer.from(`Bearer ${secret}`)
  const given = Buffer.from(request.headers.get('authorization') ?? '')
  return expected.length === given.length && timingSafeEqual(expected, given)
}

// Vercel Cron calls this with `Authorization: Bearer $CRON_SECRET`. Without the secret the route stays closed.
export async function GET(request: Request) {
  if (!isAuthorized(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const mode = new URL(request.url).searchParams.get('mode') === 'live' ? 'live' : 'full'
  if (!(await claimSyncRun(mode))) {
    return NextResponse.json({ skipped: true, reason: 'Recently synced' })
  }
  const summary = await syncResults({ mode, budgetMs: 270_000 })
  return NextResponse.json(summary)
}
