import { Download } from 'lucide-react'
import type { Metadata } from 'next'
import { pool } from '@/lib/db'
import { EXPORT_TABLES, type ExportTable } from '@/lib/export'

export const metadata: Metadata = {
  title: 'Export dát | Fantasy liga',
  description: 'Stiahni si dáta reálnych futbalových hráčov, klubov a zápasov ako CSV alebo JSON.',
}

export const dynamic = 'force-dynamic'

async function getCounts() {
  const entries = await Promise.all(
    (Object.keys(EXPORT_TABLES) as ExportTable[]).map(async (name) => {
      const { rows } = await pool.query(`SELECT count(*)::int AS n FROM ${name}`)
      return [name, rows[0].n as number] as const
    }),
  )
  return Object.fromEntries(entries) as Record<ExportTable, number>
}

export default async function ExportPage() {
  const counts = await getCounts()

  return (
    <main className="mx-auto max-w-4xl px-4 py-12">
      <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
        Export dát
      </p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight text-balance md:text-4xl">
        Dáta reálnych hráčov, klubov a zápasov
      </h1>
      <p className="mt-3 max-w-2xl leading-relaxed text-muted-foreground text-pretty">
        Exportuje sa všetko okrem fantasy tímov a používateľských účtov. Stiahni si tabuľky ako CSV
        alebo JSON a nahraj ich do nového projektu. Najprv spusti{' '}
        <a href="/api/export/schema" className="font-medium text-foreground underline">
          schema.sql
        </a>
        , potom importuj tabuľky v poradí, v akom sú uvedené nižšie.
      </p>

      <ul className="mt-8 divide-y rounded-lg border bg-card">
        {(Object.keys(EXPORT_TABLES) as ExportTable[]).map((name, index) => {
          const table = EXPORT_TABLES[name]
          return (
            <li
              key={name}
              className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between"
            >
              <div>
                <p className="font-medium">
                  <span className="mr-2 font-mono text-xs text-muted-foreground">{index + 1}.</span>
                  {table.label}{' '}
                  <span className="font-mono text-xs text-muted-foreground">
                    {name} · {counts[name].toLocaleString('sk-SK')} riadkov
                  </span>
                </p>
                <p className="text-sm text-muted-foreground">{table.description}</p>
              </div>
              <div className="flex gap-2">
                {(['csv', 'json'] as const).map((format) => (
                  <a
                    key={format}
                    href={`/api/export/${name}?format=${format}`}
                    download
                    className="inline-flex h-9 items-center gap-1.5 rounded-md border px-3 text-sm font-medium transition-colors hover:bg-muted"
                  >
                    <Download className="size-4" aria-hidden="true" />
                    {format.toUpperCase()}
                  </a>
                ))}
              </div>
            </li>
          )
        })}
      </ul>
    </main>
  )
}
