import { ArrowRight, Clock, Trophy } from 'lucide-react'
import Link from 'next/link'
import { ClubShirt } from '@/components/club-shirt'
import { PlayerLink } from '@/components/player-link'
import { Button } from '@/components/ui/button'
import { formatPrice, POSITION_LABEL } from '@/lib/game'
import {
  formatDeadline,
  getLeaderboard,
  getLeague,
  getMarketPlayers,
  getMyTeam,
  getNextGameweek,
  getSession,
} from '@/lib/queries'

export default async function LeagueHomePage({ params }: { params: Promise<{ liga: string }> }) {
  const { liga } = await params
  const league = await getLeague(liga)
  const [session, nextGw, players, leaderboard] = await Promise.all([
    getSession(),
    getNextGameweek(league.id),
    getMarketPlayers(league.id),
    getLeaderboard(league.id, 5),
  ])
  const team = session?.user ? await getMyTeam(league.id) : null
  const base = `/liga/${liga}`
  const topPlayers = players.slice(0, 6)

  return (
    <main>
      <section className="bg-primary text-primary-foreground">
        <div className="mx-auto grid max-w-6xl gap-10 px-4 pb-16 pt-12 md:grid-cols-[1.3fr_1fr] md:items-end md:pt-20">
          <div>
            <p className="font-mono text-xs uppercase tracking-widest text-accent">
              {league.groupName} · Sezóna 2026/27
            </p>
            <h1 className="mt-3 text-4xl font-semibold tracking-tight text-balance md:text-6xl">
              Fantasy futbal pre <span className="text-accent">{league.name}</span>
            </h1>
            <p className="mt-4 max-w-lg text-lg leading-relaxed text-primary-foreground/80 text-pretty">
              Poskladaj si 15-členný káder z hráčov regionálnej ligy, vyber kapitána
              a zbieraj body za góly, asistencie aj čisté kontá. Každá liga je samostatná súťaž s vlastnou tabuľkou.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Button
                nativeButton={false}
                render={<Link href={session?.user ? `${base}/tim` : '/sign-up'} />}
                size="lg"
                className="bg-accent text-accent-foreground hover:bg-accent/90"
              >
                {team ? 'Upraviť môj tím' : 'Vytvoriť tím'}
                <ArrowRight className="size-4" aria-hidden />
              </Button>
              <Button
                nativeButton={false}
                render={<Link href="/pravidla" />}
                size="lg"
                variant="outline"
                className="border-primary-foreground/25 bg-transparent text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground"
              >
                Ako to funguje
              </Button>
            </div>
          </div>
          <div className="rounded-xl border border-primary-foreground/15 bg-primary-foreground/5 p-5">
            <div className="flex items-center gap-2 text-sm text-primary-foreground/70">
              <Clock className="size-4" aria-hidden />
              Uzávierka ďalšieho kola
            </div>
            {nextGw ? (
              <>
                <p className="mt-2 font-mono text-5xl font-semibold">{nextGw.id}. kolo</p>
                <p className="mt-1 capitalize text-primary-foreground/80">
                  {formatDeadline(nextGw.deadline)}
                </p>
              </>
            ) : (
              <p className="mt-2 text-2xl font-semibold">Sezóna skončila</p>
            )}
            <dl className="mt-5 grid grid-cols-3 gap-3 border-t border-primary-foreground/15 pt-4 text-center">
              <div>
                <dt className="text-xs text-primary-foreground/60">Rozpočet</dt>
                <dd className="font-mono text-lg font-semibold">100 M€</dd>
              </div>
              <div>
                <dt className="text-xs text-primary-foreground/60">Káder</dt>
                <dd className="font-mono text-lg font-semibold">15</dd>
              </div>
              <div>
                <dt className="text-xs text-primary-foreground/60">Max/klub</dt>
                <dd className="font-mono text-lg font-semibold">3</dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      <div className="mx-auto grid max-w-6xl gap-6 px-4 py-12 lg:grid-cols-[1.4fr_1fr]">
        <section aria-labelledby="top-players" className="rounded-xl border bg-card">
          <div className="flex items-center justify-between border-b px-5 py-4">
            <h2 id="top-players" className="font-semibold">Najlepší hráči sezóny</h2>
            <Link href={`${base}/hraci`} className="text-sm font-medium text-primary hover:underline">
              Všetci hráči
            </Link>
          </div>
          <ul className="divide-y">
            {topPlayers.map((p, i) => (
              <li key={p.id} className="flex items-center gap-3 px-5 py-3">
                <span className="w-5 font-mono text-sm text-muted-foreground">{i + 1}</span>
                <ClubShirt color={p.clubColor} goalkeeper={p.position === 'GK'} />
                <div className="min-w-0 flex-1">
                  <PlayerLink leagueSlug={liga} id={p.id} name={p.name} className="block truncate font-medium" />
                  <p className="truncate text-xs text-muted-foreground">
                    {p.clubName} · {POSITION_LABEL[p.position]} · {formatPrice(p.price)}
                  </p>
                </div>
                <span className="font-mono text-lg font-semibold">{p.totalPoints}</span>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="leaders" className="rounded-xl border bg-card">
          <div className="flex items-center justify-between border-b px-5 py-4">
            <h2 id="leaders" className="flex items-center gap-2 font-semibold">
              <Trophy className="size-4 text-primary" aria-hidden />
              Celková tabuľka
            </h2>
            <Link href={`${base}/tabulka`} className="text-sm font-medium text-primary hover:underline">
              Celá tabuľka
            </Link>
          </div>
          {leaderboard.length === 0 ? (
            <p className="px-5 py-10 text-center text-sm text-muted-foreground">
              Zatiaľ žiadne tímy. Buď prvý!
            </p>
          ) : (
            <ol className="divide-y">
              {leaderboard.map((row, i) => (
                <li key={row.id} className="flex items-center gap-3 px-5 py-3">
                  <span className="w-5 font-mono text-sm text-muted-foreground">{i + 1}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-medium">{row.name}</p>
                    <p className="truncate text-xs text-muted-foreground">{row.manager}</p>
                  </div>
                  <span className="font-mono text-lg font-semibold">{row.total}</span>
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>
    </main>
  )
}
