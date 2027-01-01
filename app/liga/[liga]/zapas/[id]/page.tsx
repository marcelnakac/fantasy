import { ChevronLeft } from 'lucide-react'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ClubLogo } from '@/components/club-logo'
import { MatchTimeline } from '@/components/match-timeline'
import { PlayerLink } from '@/components/player-link'
import { formatKickoff, getFixture, getLeague, getMatchEvents, type MatchEvent } from '@/lib/queries'

type Params = Promise<{ liga: string; id: string }>

export async function generateMetadata({ params }: { params: Params }) {
  const { id } = await params
  const fixture = Number.isInteger(Number(id)) ? await getFixture(Number(id)) : null
  if (!fixture) return { title: 'Zápas · Fantasy liga' }
  return { title: `${fixture.homeName} – ${fixture.awayName} · Fantasy liga` }
}

function ScorerList({
  leagueSlug,
  events,
  align,
}: {
  leagueSlug: string
  events: MatchEvent[]
  align: 'left' | 'right'
}) {
  const byPlayer = new Map<string, { id: number | null; name: string; minutes: string[] }>()
  for (const e of events) {
    const key = `${e.playerId ?? e.playerName}`
    const label = e.detail === 'goal_penalty' ? `${e.minute}' (11 m)` : `${e.minute}'`
    const entry = byPlayer.get(key) ?? { id: e.playerId, name: e.playerName ?? 'Neznámy hráč', minutes: [] }
    entry.minutes.push(label)
    byPlayer.set(key, entry)
  }
  return (
    <ul className={align === 'right' ? 'text-right' : 'text-left'}>
      {[...byPlayer.values()].map((s) => (
        <li key={`${s.id}-${s.name}`} className="text-sm">
          <PlayerLink leagueSlug={leagueSlug} id={s.id} name={s.name} className="font-medium" />{' '}
          <span className="font-mono text-xs text-muted-foreground">{s.minutes.join(', ')}</span>
        </li>
      ))}
    </ul>
  )
}

export default async function MatchPage({ params }: { params: Params }) {
  const { liga, id } = await params
  const league = await getLeague(liga)
  const fixtureId = Number(id)
  if (!Number.isInteger(fixtureId)) notFound()

  const [fixture, events] = await Promise.all([getFixture(fixtureId), getMatchEvents(fixtureId)])
  if (!fixture || fixture.leagueId !== league.id) notFound()

  const played = fixture.homeScore !== null && fixture.awayScore !== null
  const goals = events.filter((e) => e.eventType === 'goal')
  const homeGoals = goals.filter((e) => e.clubId === fixture.homeId)
  const awayGoals = goals.filter((e) => e.clubId === fixture.awayId)

  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <Link
        href={`/liga/${liga}/program?kolo=${fixture.round}`}
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ChevronLeft className="size-4" />
        Program zápasov
      </Link>

      <section className="mt-4 overflow-hidden rounded-xl border bg-card" aria-label="Výsledok zápasu">
        <div className="px-4 py-6 text-center">
          <p className="text-xs uppercase tracking-wider text-muted-foreground">
            {fixture.round}. kolo · {formatKickoff(fixture.kickoff)}
            {fixture.venue && ` · ${fixture.venue}`}
            {fixture.status === 'KONTUMOVANY' && ' · kontumovaný'}
          </p>
          <h1 className="sr-only">
            {fixture.homeName} – {fixture.awayName}
          </h1>
          <div className="mt-5 grid grid-cols-[1fr_auto_1fr] items-center gap-3">
            <Link href={`/liga/${liga}/program?klub=${fixture.homeId}`} className="flex flex-col items-center gap-2 hover:underline">
              <ClubLogo logoUrl={fixture.homeLogo} color={fixture.homeColor} name={fixture.homeName} className="size-14" />
              <span className="text-sm font-semibold sm:text-base">{fixture.homeName}</span>
            </Link>
            <span className="rounded-lg bg-primary px-4 py-2 font-mono text-2xl font-semibold text-primary-foreground sm:text-3xl">
              {played ? `${fixture.homeScore} : ${fixture.awayScore}` : 'vs'}
            </span>
            <Link href={`/liga/${liga}/program?klub=${fixture.awayId}`} className="flex flex-col items-center gap-2 hover:underline">
              <ClubLogo logoUrl={fixture.awayLogo} color={fixture.awayColor} name={fixture.awayName} className="size-14" />
              <span className="text-sm font-semibold sm:text-base">{fixture.awayName}</span>
            </Link>
          </div>
          {goals.length > 0 && (
            <div className="mt-5 grid grid-cols-2 gap-6 border-t pt-4">
              <ScorerList leagueSlug={liga} events={homeGoals} align="right" />
              <ScorerList leagueSlug={liga} events={awayGoals} align="left" />
            </div>
          )}
        </div>
      </section>

      <section className="mt-6" aria-labelledby="priebeh">
        <h2 id="priebeh" className="mb-2 text-lg font-semibold">
          Priebeh zápasu
        </h2>
        <div className="overflow-hidden rounded-xl border bg-card">
          {played ? (
            <MatchTimeline leagueSlug={liga} events={events} homeId={fixture.homeId} awayId={fixture.awayId} />
          ) : (
            <p className="px-4 py-10 text-center text-sm text-muted-foreground">
              Zápas sa ešte nehral. Udalosti sa zobrazia po jeho odohraní.
            </p>
          )}
        </div>
      </section>
    </main>
  )
}
