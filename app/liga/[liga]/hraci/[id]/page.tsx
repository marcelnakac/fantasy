import { ArrowLeft, ExternalLink } from 'lucide-react'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ClubLogo } from '@/components/club-logo'
import { ClubShirt } from '@/components/club-shirt'
import { FixtureRow } from '@/components/fixture-row'
import { PlayerCharts, type ChartPoint } from '@/components/player-charts'
import { PlayerMatchLog } from '@/components/player-match-log'
import { formatPrice, POSITION_LABEL } from '@/lib/game'
import { getFixtures, getLeague, getPlayerDetail, getPlayerMatchLog } from '@/lib/queries'

type Params = Promise<{ liga: string; id: string }>

export async function generateMetadata({ params }: { params: Params }) {
  const player = await getPlayerDetail(Number((await params).id))
  return { title: player ? `${player.name} · Fantasy liga` : 'Hráč nenájdený' }
}

export default async function PlayerPage({ params }: { params: Params }) {
  const { liga, id: rawId } = await params
  const league = await getLeague(liga)
  const id = Number(rawId)
  if (!Number.isInteger(id)) notFound()

  const player = await getPlayerDetail(id)
  if (!player || player.leagueId !== league.id) notFound()

  const [fixtures, fullLog] = await Promise.all([
    getFixtures(league.id, player.clubId),
    getPlayerMatchLog(player.id, player.clubId, 40),
  ])
  const matchLog = fullLog.slice(0, 10)
  let running = 0
  const chartData: ChartPoint[] = [...fullLog].reverse().map((m) => {
    running += m.points
    return {
      round: m.round,
      label: `${m.round}.`,
      points: m.points,
      cumulative: running,
      minutes: m.minutes,
      played: m.played,
    }
  })
  const playedMatches = fullLog.filter((m) => m.played)
  const avgPoints = playedMatches.length
    ? (playedMatches.reduce((sum, m) => sum + m.points, 0) / playedMatches.length).toFixed(1)
    : '–'
  const bestMatch = playedMatches.reduce((max, m) => Math.max(max, m.points), 0)
  const now = Date.now()
  const upcoming = fixtures.filter((f) => f.homeScore === null && f.kickoff.getTime() > now - 3 * 3600_000)

  const stats = [
    { label: 'Zápasy', value: player.appearances },
    { label: 'Odohrané minúty', value: player.minutes.toLocaleString('sk-SK') },
    { label: 'Góly', value: player.goals },
    { label: 'Žlté karty', value: player.yellowCards },
    { label: 'Druhé žlté', value: player.secondYellowCards },
    { label: 'Červené karty', value: player.redCards },
    { label: 'Priemer bodov / zápas', value: avgPoints },
    { label: 'Najlepší zápas (body)', value: playedMatches.length ? bestMatch : '–' },
    { label: 'Minút na zápas', value: player.appearances ? Math.round(player.minutes / player.appearances) : '–' },
  ]

  const futbalnetUrl =
    player.sportnetId && player.slug
      ? `https://sportnet.sme.sk/futbalnet/clen/${player.sportnetId}/${player.slug}/`
      : null

  return (
    <main className="mx-auto max-w-4xl px-4 py-8">
      <Link
        href={`/liga/${liga}/hraci`}
        className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" /> Všetci hráči
      </Link>

      <header className="mt-4 flex flex-wrap items-center gap-4">
        <ClubShirt color={player.clubColor} goalkeeper={player.position === 'GK'} className="size-14" />
        <div className="min-w-0 flex-1">
          <h1 className="text-3xl font-semibold tracking-tight">{player.name}</h1>
          <p className="text-muted-foreground">
            <Link
              href={`/liga/${liga}/program?klub=${player.clubId}`}
              className="inline-flex items-center gap-1.5 align-middle hover:underline"
            >
              <ClubLogo logoUrl={player.clubLogo} color={player.clubColor} name={player.clubName} className="size-5" />
              {player.clubName}
            </Link>{' '}
            · {POSITION_LABEL[player.position]}
          </p>
        </div>
        <div className="text-right">
          <p className="font-mono text-xl font-semibold">{formatPrice(player.price)}</p>
          <p className="text-xs text-muted-foreground">{player.fantasyPoints} fantasy bodov</p>
        </div>
      </header>

      <section aria-labelledby="stats-heading" className="mt-8">
        <h2 id="stats-heading" className="text-lg font-semibold">
          Štatistiky sezóny 2026/27
        </h2>
        {player.sportnetId ? (
          <dl className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {stats.map((s) => (
              <div key={s.label} className="rounded-xl border bg-card p-4">
                <dt className="text-xs uppercase tracking-wider text-muted-foreground">{s.label}</dt>
                <dd className="mt-1 font-mono text-2xl font-semibold">{s.value}</dd>
              </div>
            ))}
          </dl>
        ) : (
          <p className="mt-3 rounded-xl border bg-card p-4 text-sm text-muted-foreground">
            Pre tohto hráča zatiaľ nie sú vo Futbalnete dostupné žiadne štatistiky.
          </p>
        )}
        {futbalnetUrl && (
          <a
            href={futbalnetUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-foreground hover:underline"
          >
            Profil na Futbalnete <ExternalLink className="size-3.5" />
          </a>
        )}
      </section>

      {chartData.length > 0 && (
        <section aria-labelledby="charts-heading" className="mt-8">
          <h2 id="charts-heading" className="text-lg font-semibold">
            Vývoj výkonov
          </h2>
          <PlayerCharts data={chartData} />
        </section>
      )}

      <FixtureSection leagueSlug={liga} title="Najbližšie zápasy" fixtures={upcoming.slice(0, 5)} clubId={player.clubId} />
      <PlayerMatchLog leagueSlug={liga} rows={matchLog} />
    </main>
  )
}

function FixtureSection({
  leagueSlug,
  title,
  fixtures,
  clubId,
}: {
  leagueSlug: string
  title: string
  fixtures: Awaited<ReturnType<typeof getFixtures>>
  clubId: number
}) {
  if (fixtures.length === 0) return null
  return (
    <section className="mt-8">
      <h2 className="text-lg font-semibold">{title}</h2>
      <ul className="mt-3 divide-y overflow-hidden rounded-xl border bg-card">
        {fixtures.map((f) => (
          <FixtureRow leagueSlug={leagueSlug} key={f.id} fixture={f} highlightClubId={clubId} />
        ))}
      </ul>
    </section>
  )
}
