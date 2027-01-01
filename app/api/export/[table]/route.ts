import { pool } from '@/lib/db'
import { EXPORT_TABLES, SCHEMA_SQL, type ExportTable } from '@/lib/export'
import { getClientIp, rateLimit } from '@/lib/rate-limit'

export const dynamic = 'force-dynamic'
export const maxDuration = 60

function toCsvValue(value: unknown): string {
  if (value === null || value === undefined) return ''
  const text = value instanceof Date ? value.toISOString() : String(value)
  return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
}

function toCsv(rows: Record<string, unknown>[], columns: string[]): string {
  const lines = [columns.join(',')]
  for (const row of rows) lines.push(columns.map((c) => toCsvValue(row[c])).join(','))
  return lines.join('\n')
}

export async function GET(request: Request, { params }: { params: Promise<{ table: string }> }) {
  const ip = await getClientIp()
  const limited = await rateLimit(`export:${ip}`, 20, 60)
  if (!limited.allowed) {
    return new Response('Too many requests', {
      status: 429,
      headers: { 'Retry-After': String(limited.retryAfter) },
    })
  }

  const { table } = await params
  const format = new URL(request.url).searchParams.get('format') === 'json' ? 'json' : 'csv'

  if (table === 'schema') {
    return new Response(SCHEMA_SQL, {
      headers: {
        'Content-Type': 'application/sql; charset=utf-8',
        'Content-Disposition': 'attachment; filename="schema.sql"',
      },
    })
  }

  if (!Object.hasOwn(EXPORT_TABLES, table)) {
    return new Response('Unknown table', { status: 404 })
  }

  const name = table as ExportTable
  const { orderBy } = EXPORT_TABLES[name]
  const { rows, fields } = await pool.query(`SELECT * FROM ${name} ORDER BY ${orderBy}`)
  const columns = fields.map((f) => f.name)

  const body = format === 'json' ? JSON.stringify(rows) : toCsv(rows, columns)
  return new Response(body, {
    headers: {
      'Content-Type':
        format === 'json' ? 'application/json; charset=utf-8' : 'text/csv; charset=utf-8',
      'Content-Disposition': `attachment; filename="${name}.${format}"`,
      'Cache-Control': 'no-store',
    },
  })
}
