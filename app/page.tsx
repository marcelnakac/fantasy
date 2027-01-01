import { ArrowRight } from 'lucide-react'
import Link from 'next/link'
import { LeaguePicker } from '@/components/league-picker'
import { Button } from '@/components/ui/button'
import { formatDeadline, getLeagueSummaries, getMyTeams, getSession } from '@/lib/queries'

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ zvaz?: string; liga?: string }>
}) {
  const [session, leagues, myTeams, params] = await Promise.all([
    getSession(),
    getLeagueSummaries(),
    getMyTeams(),
    searchParams,
  ])
  const teamLeagueIds = new Set(myTeams.map((t) => t.leagueId))
  const pickerLeagues = leagues.map((l) => ({
    id: l.id,
    slug: l.slug,
    name: l.name,
    tier: l.tier,
    groupName: l.groupName,
    federation: l.federation,
    clubCount: l.clubCount,
    managerCount: l.managerCount,
    playedRounds: l.playedRounds,
    totalRounds: l.totalRounds,
    deadlineLabel: l.nextDeadline ? formatDeadline(l.nextDeadline) : null,
    hasTeam: teamLeagueIds.has(l.id),
  }))

  return (
    <main>
      <section className="bg-primary text-primary-foreground">
        <div className="mx-auto max-w-6xl px-4 pb-14 pt-12 md:pt-20">
          <p className="font-mono text-xs uppercase tracking-widest text-accent">
            Sezóna 2026/27 · Východ · Stred · Západ · Bratislava
          </p>
          <h1 className="mt-3 max-w-3xl text-4xl font-semibold tracking-tight text-balance md:text-6xl">
            Fantasy futbal pre <span className="text-accent">3. až 8. ligu</span>
          </h1>
          <p className="mt-4 max-w-xl text-lg leading-relaxed text-primary-foreground/80 text-pretty">
            Každá súťaž je samostatná hra s vlastnými hráčmi, tabuľkou a uzávierkami. Vyber si zväz,
            ligu a vytvor si svoj tím.
          </p>
          {session?.user ? (
            <p className="mt-6 text-sm text-primary-foreground/70">
              Prihlásený ako {session.user.name} · tímy v {myTeams.length} z {leagues.length}{' '}
              súťaží
            </p>
          ) : (
            <div className="mt-8 flex flex-wrap gap-3">
              <Button
                nativeButton={false}
                render={<Link href="/sign-up" />}
                size="lg"
                className="bg-accent text-accent-foreground hover:bg-accent/90"
              >
                Vytvoriť účet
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
          )}
        </div>
      </section>

      <div className="mx-auto max-w-6xl px-4 py-12">
        <LeaguePicker
          leagues={pickerLeagues}
          signedIn={Boolean(session?.user)}
          initialFederation={params.zvaz}
          initialLeague={params.liga}
        />
      </div>
    </main>
  )
}
