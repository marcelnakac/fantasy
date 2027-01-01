import { headers } from 'next/headers'
import { pool } from '@/lib/db'

export async function getClientIp(): Promise<string> {
  const h = await headers()
  const forwarded = h.get('x-vercel-forwarded-for') ?? h.get('x-forwarded-for')
  return forwarded?.split(',')[0]?.trim() || 'unknown'
}

type RateLimitResult = { allowed: boolean; retryAfter: number }

/**
 * Fixed-window counter stored in Postgres. The upsert is a single atomic
 * statement, so concurrent requests cannot slip past the limit.
 */
export async function rateLimit(
  key: string,
  limit: number,
  windowSeconds: number,
): Promise<RateLimitResult> {
  try {
    const { rows } = await pool.query<{ count: number; retry_after: number }>(
      `INSERT INTO app_rate_limits AS r (key, count, window_start)
       VALUES ($1, 1, now())
       ON CONFLICT (key) DO UPDATE SET
         count = CASE WHEN r.window_start <= now() - make_interval(secs => $2)
                      THEN 1 ELSE r.count + 1 END,
         window_start = CASE WHEN r.window_start <= now() - make_interval(secs => $2)
                             THEN now() ELSE r.window_start END
       RETURNING count,
         GREATEST(1, CEIL(EXTRACT(EPOCH FROM (window_start + make_interval(secs => $2) - now()))))::int AS retry_after`,
      [key, windowSeconds],
    )

    if (Math.random() < 0.01) {
      void pool
        .query(`DELETE FROM app_rate_limits WHERE window_start < now() - interval '1 day'`)
        .catch(() => undefined)
    }

    const row = rows[0]
    return { allowed: row.count <= limit, retryAfter: row.retry_after }
  } catch (error) {
    // A broken limiter must not take the whole site down with it.
    console.error('[rate-limit]', error)
    return { allowed: true, retryAfter: 0 }
  }
}

function formatWait(seconds: number) {
  if (seconds < 60) return `${seconds} s`
  return `${Math.ceil(seconds / 60)} min`
}

/** Returns a user-facing error message when the limit is exceeded, otherwise null. */
export async function checkRateLimit(
  scope: string,
  identity: string,
  limit: number,
  windowSeconds: number,
): Promise<string | null> {
  const result = await rateLimit(`${scope}:${identity}`, limit, windowSeconds)
  if (result.allowed) return null
  return `Príliš veľa pokusov. Skús to znova o ${formatWait(result.retryAfter)}.`
}
