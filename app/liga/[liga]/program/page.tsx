import { ChevronLeft, ChevronRight } from 'lucide-react'
import Link from 'next/link'
import { FixtureRow } from '@/components/fixture-row'
import { getClubs, getFixtures, getLeague } from '@/lib/queries'
import { cn } from '@/lib/utils'

type SearchParams = Promise<{ kolo?: string; klub?: string }>
type Params = Promise<{ liga: string }>

export default async function SchedulePage({ params, searchParams }: { params: Params; searchParams: SearchParams }) {
  const { liga } = await params
  const league = await getLeague(liga)
  const { kolo, klub } = await searchParams
  const clubId = klub && Number.isInteger(Number(klub)) ? Number(klub) : undefined

  const [allClubs, fixtures] = await Promise.all([
    getClubs(league.id),
    getFixtures(league.id, clubId),
  ])
  const selectedClub = allClubs.find((c) => c.id === clubId)

  const rounds = [...new Set(fixtures.map((f) => f.round))]
  const now = Date.now()
  const upcomingRound = fixtures.find((f) => f.homeScore === null && f.kickoff.getTime() > now - 3 * 3600_000)?.round
  const requestedRound = Number(kolo)
  const round = rounds.includes(requestedRound) ? requestedRound : (upcomingRound ?? rounds[rounds.length - 1])

  const visible = clubId ? fixtures : fixtures.filter((f) => f.round === round)
  const roundIndex = rounds.indexOf(round)
  const roundHref = (r: number) => `/liga/${liga}/program?kolo=${r}`

  return (
    <main className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="text-3xl font-semibold tracking-tight">Program zápasov</h1>
      <p className="mt-1 text-muted-foreground">
        {selectedClub
          ? `Všetky zápasy klubu ${selectedClub.name} v sezóne 2026/27.`
          : `${league.name} (${league.groupName}), sezóna 2026/27. Údaje z Futbalnetu.`}
      </p>

      <div className="mt-6 flex flex-wrap gap-1.5" aria-label="Filter klubov">
        <Link
          href={`/liga/${liga}/program`}
          className={cn(
            'rounded-full border px-3 py-1 text-xs font-medium hover:bg-muted',
            !clubId && 'border-primary bg-primary text-primary-foreground hover:bg-primary',
          )}
        >
          Všetky kluby
        </Link>
        {allClubs.map((c) => (
          <Link
            key={c.id}
            href={`/liga/${liga}/program?klub=${c.id}`}
            className={cn(
              'rounded-full border px-3 py-1 text-xs font-medium hover:bg-muted',
              c.id === clubId && 'border-primary bg-primary text-primary-foreground hover:bg-primary',
            )}
          >
            {c.shortName}
          </Link>
        ))}
      </div>

      {!clubId && rounds.length > 0 && (
        <div className="mt-6 flex items-center justify-between gap-2">
          {roundIndex > 0 ? (
            <Link
              href={roundHref(rounds[roundIndex - 1])}
              aria-label="Predchádzajúce kolo"
              className="rounded-md border p-2 hover:bg-muted"
            >
              <ChevronLeft className="size-4" />
            </Link>
          ) : (
            <span className="size-8" />
          )}
          <h2 className="text-lg font-semibold">{round}. kolo</h2>
          {roundIndex < rounds.length - 1 ? (
            <Link
              href={roundHref(rounds[roundIndex + 1])}
              aria-label="Nasledujúce kolo"
              className="rounded-md border p-2 hover:bg-muted"
            >
              <ChevronRight className="size-4" />
            </Link>
          ) : (
            <span className="size-8" />
          )}
        </div>
      )}

      <div className="mt-4 overflow-hidden rounded-xl border bg-card">
        {clubId ? (
          <ul className="divide-y">
            {visible.map((f) => (
              <div key={f.id}>
                <p className="bg-muted/50 px-4 py-1.5 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  {f.round}. kolo
                </p>
                <FixtureRow leagueSlug={liga} fixture={f} highlightClubId={clubId} />
              </div>
            ))}
          </ul>
        ) : (
          <ul className="divide-y">
            {visible.map((f) => (
              <FixtureRow leagueSlug={liga} key={f.id} fixture={f} />
            ))}
          </ul>
        )}
        {visible.length === 0 && (
          <p className="px-4 py-10 text-center text-sm text-muted-foreground">Žiadne zápasy.</p>
        )}
      </div>
    </main>
  )
}
