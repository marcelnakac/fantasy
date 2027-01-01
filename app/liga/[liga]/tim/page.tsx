import { redirect } from 'next/navigation'
import { CreateTeamForm } from '@/components/create-team-form'
import { SquadEditor } from '@/components/squad-editor'
import {
  formatDeadline,
  getLeague,
  getMarketPlayers,
  getMyTeam,
  getNextGameweek,
  getSelection,
  getSession,
  getTeamHistory,
} from '@/lib/queries'

export default async function TeamPage({ params }: { params: Promise<{ liga: string }> }) {
  const { liga } = await params
  const league = await getLeague(liga)
  const session = await getSession()
  if (!session?.user) redirect('/sign-in')

  const team = await getMyTeam(league.id)
  if (!team) {
    return (
      <main className="flex min-h-[calc(100dvh-3.5rem)] items-center justify-center px-4 py-12">
        <CreateTeamForm leagueSlug={league.slug} leagueName={league.name} />
      </main>
    )
  }

  const [players, nextGw, history] = await Promise.all([
    getMarketPlayers(league.id),
    getNextGameweek(league.id),
    getTeamHistory(team.id, league.id),
  ])
  const selection = await getSelection(team.id, nextGw?.id ?? 999)
  const total = history.reduce((sum, h) => sum + h.points, 0)

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-muted-foreground">Manažér: {session.user.name}</p>
          <h1 className="text-3xl font-semibold tracking-tight">{team.name}</h1>
        </div>
        <dl className="flex gap-6">
          <div>
            <dt className="text-xs text-muted-foreground">Celkovo bodov</dt>
            <dd className="font-mono text-2xl font-semibold">{total}</dd>
          </div>
          <div>
            <dt className="text-xs text-muted-foreground">Ďalšia uzávierka</dt>
            <dd className="text-sm font-medium capitalize">
              {nextGw ? `${nextGw.id}. kolo · ${formatDeadline(nextGw.deadline)}` : 'Sezóna skončila'}
            </dd>
          </div>
        </dl>
      </div>

      {history.some((h) => h.points !== 0) && (
        <ol aria-label="Body po kolách" className="mt-6 flex gap-2 overflow-x-auto pb-1">
          {history.map((h) => (
            <li key={h.gw} className="min-w-16 rounded-lg border bg-card px-3 py-2 text-center">
              <p className="text-xs text-muted-foreground">{h.gw}. kolo</p>
              <p className="font-mono text-lg font-semibold">{h.points}</p>
            </li>
          ))}
        </ol>
      )}

      <SquadEditor
        leagueSlug={league.slug}
        players={players}
        initial={selection}
        locked={!nextGw}
        gameweekLabel={nextGw ? `${nextGw.id}. kolo` : ''}
      />
    </main>
  )
}
