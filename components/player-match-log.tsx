import Link from 'next/link'
import { formatKickoff, type PlayerMatchLogRow } from '@/lib/queries'
import { cn } from '@/lib/utils'

function details(row: PlayerMatchLogRow) {
  const parts: string[] = [`${row.minutes}'`]
  if (row.goals > 0) parts.push(`${row.goals}× gól`)
  if (row.assists > 0) parts.push(`${row.assists}× asistencia`)
  if (row.cleanSheet) parts.push('čisté konto')
  if (row.yellow > 0) parts.push(row.yellow > 1 ? '2× ŽK' : 'ŽK')
  if (row.red > 0) parts.push('ČK')
  return parts.join(' · ')
}

export function PlayerMatchLog({ leagueSlug, rows }: { leagueSlug: string; rows: PlayerMatchLogRow[] }) {
  if (rows.length === 0) return null
  return (
    <section aria-labelledby="match-log-heading" className="mt-8">
      <h2 id="match-log-heading" className="text-lg font-semibold">
        Posledné zápasy
      </h2>
      <ul className="mt-3 divide-y overflow-hidden rounded-xl border bg-card">
        {rows.map((row) => {
          const result =
            row.ownScore > row.opponentScore ? 'V' : row.ownScore < row.opponentScore ? 'P' : 'R'
          return (
            <li key={row.fixtureId}>
              <Link
                href={`/liga/${leagueSlug}/zapas/${row.fixtureId}`}
                className="flex items-center gap-3 px-4 py-3 hover:bg-muted/50"
              >
                <span
                  aria-label={result === 'V' ? 'Výhra' : result === 'P' ? 'Prehra' : 'Remíza'}
                  className={cn(
                    'flex size-7 shrink-0 items-center justify-center rounded-md font-mono text-xs font-bold',
                    result === 'V' && 'bg-primary text-primary-foreground',
                    result === 'P' && 'bg-destructive/15 text-destructive',
                    result === 'R' && 'bg-muted text-muted-foreground',
                  )}
                >
                  {result}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">
                    {row.isHome ? 'vs' : '@'} {row.opponentName}{' '}
                    <span className="font-mono">
                      {row.isHome
                        ? `${row.ownScore}:${row.opponentScore}`
                        : `${row.opponentScore}:${row.ownScore}`}
                    </span>
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {row.round}. kolo · {formatKickoff(row.kickoff)}
                    {' · '}
                    {row.played ? details(row) : 'nenastúpil'}
                  </p>
                </div>
                <div className="text-right">
                  <p
                    className={cn(
                      'font-mono text-xl font-semibold',
                      !row.played && 'text-muted-foreground',
                      row.played && row.points < 0 && 'text-destructive',
                    )}
                  >
                    {row.played ? row.points : '—'}
                  </p>
                  <p className="text-[10px] uppercase tracking-wider text-muted-foreground">bodov</p>
                </div>
              </Link>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
