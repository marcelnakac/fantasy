import { and, asc, eq } from 'drizzle-orm'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { saveClubStats, setGameweekFinished } from '@/app/actions/team'
import { PlayerLink } from '@/components/player-link'
import { Button } from '@/components/ui/button'
import { db } from '@/lib/db'
import { playerStats, players } from '@/lib/db/schema'
import { POSITION_LABEL, POSITIONS } from '@/lib/game'
import { isAdminEmail } from '@/lib/admin'
import { getClubs, getGameweeks, getLeague, getSession } from '@/lib/queries'
import { cn } from '@/lib/utils'

export default async function AdminPage({
  params: routeParams,
  searchParams,
}: {
  params: Promise<{ liga: string }>
  searchParams: Promise<{ kolo?: string; klub?: string }>
}) {
  const { liga } = await routeParams
  const league = await getLeague(liga)
  const session = await getSession()
  if (!session?.user) redirect('/sign-in')
  if (!isAdminEmail(session.user.email)) {
    return (
      <main className="mx-auto max-w-xl px-4 py-16 text-center">
        <h1 className="text-2xl font-semibold">Prístup zamietnutý</h1>
        <p className="mt-2 text-muted-foreground">Táto sekcia je len pre administrátora ligy.</p>
      </main>
    )
  }

  const params = await searchParams
  const [gws, clubList] = await Promise.all([getGameweeks(league.id), getClubs(league.id)])
  const gwId = Number(params.kolo) || gws.find((g) => !g.finished)?.id || gws[0]?.id
  const clubId = Number(params.klub) || clubList[0]?.id
  const gw = gws.find((g) => g.id === gwId)

  const rows = await db
    .select({
      id: players.id,
      name: players.name,
      position: players.position,
      minutes: playerStats.minutes,
      goals: playerStats.goals,
      assists: playerStats.assists,
      cleanSheet: playerStats.cleanSheet,
      yellow: playerStats.yellow,
      red: playerStats.red,
      points: playerStats.points,
    })
    .from(players)
    .leftJoin(
      playerStats,
      and(eq(playerStats.playerId, players.id), eq(playerStats.gameweekId, gwId)),
    )
    .where(eq(players.clubId, clubId))
    .orderBy(asc(players.name))
  rows.sort((a, b) => POSITIONS.indexOf(a.position) - POSITIONS.indexOf(b.position))

  const href = (kolo: number, klub: number) => `/liga/${liga}/admin?kolo=${kolo}&klub=${klub}`

  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-3xl font-semibold tracking-tight">Zadávanie výsledkov</h1>
      <p className="mt-1 text-muted-foreground">
        Vyber kolo a klub, vyplň štatistiky hráčov. Body sa prepočítajú automaticky.
      </p>

      <nav aria-label="Kolá" className="mt-6 flex gap-1.5 overflow-x-auto pb-1">
        {gws.map((g) => (
          <Link
            key={g.id}
            href={href(g.id, clubId)}
            aria-current={g.id === gwId ? 'page' : undefined}
            className={cn(
              'shrink-0 rounded-md border px-3 py-1.5 font-mono text-sm',
              g.id === gwId ? 'border-primary bg-primary text-primary-foreground' : 'bg-card hover:bg-muted',
              g.finished && g.id !== gwId && 'text-muted-foreground',
            )}
          >
            {g.id}
          </Link>
        ))}
      </nav>

      <nav aria-label="Kluby" className="mt-3 flex flex-wrap gap-1.5">
        {clubList.map((c) => (
          <Link
            key={c.id}
            href={href(gwId, c.id)}
            aria-current={c.id === clubId ? 'page' : undefined}
            className={cn(
              'rounded-md border px-2.5 py-1 text-sm',
              c.id === clubId ? 'border-primary bg-primary text-primary-foreground' : 'bg-card hover:bg-muted',
            )}
          >
            {c.shortName}
          </Link>
        ))}
      </nav>

      {gw && (
        <form action={setGameweekFinished} className="mt-4 flex items-center gap-3 text-sm">
          <input type="hidden" name="gameweekId" value={gw.id} />
          <input type="hidden" name="leagueId" value={league.id} />
          <input type="hidden" name="finished" value={String(!gw.finished)} />
          <span>
            {gw.id}. kolo je <strong>{gw.finished ? 'uzavreté' : 'otvorené'}</strong>.
          </span>
          <Button type="submit" size="sm" variant="outline">
            {gw.finished ? 'Znovu otvoriť' : 'Označiť ako odohrané'}
          </Button>
        </form>
      )}

      <form action={saveClubStats} className="mt-6 overflow-hidden rounded-xl border bg-card">
        <input type="hidden" name="gameweekId" value={gwId} />
        <input type="hidden" name="clubId" value={clubId} />
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs uppercase tracking-wider text-muted-foreground">
              <tr className="border-b">
                <th scope="col" className="px-3 py-3 font-medium">Hráč</th>
                <th scope="col" className="px-2 py-3 font-medium">Min.</th>
                <th scope="col" className="px-2 py-3 font-medium">Góly</th>
                <th scope="col" className="px-2 py-3 font-medium">Asist.</th>
                <th scope="col" className="px-2 py-3 font-medium">Č. konto</th>
                <th scope="col" className="px-2 py-3 font-medium">ŽK</th>
                <th scope="col" className="px-2 py-3 font-medium">ČK</th>
                <th scope="col" className="px-3 py-3 text-right font-medium">Body</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {rows.map((r) => (
                <tr key={`${gwId}-${r.id}`}>
                  <td className="px-3 py-2">
                    <PlayerLink leagueSlug={liga} id={r.id} name={r.name} className="block font-medium" />
                    <p className="text-xs text-muted-foreground">{POSITION_LABEL[r.position]}</p>
                  </td>
                  <StatInput name={`minutes_${r.id}`} label="Minúty" value={r.minutes} max={120} />
                  <StatInput name={`goals_${r.id}`} label="Góly" value={r.goals} max={10} />
                  <StatInput name={`assists_${r.id}`} label="Asistencie" value={r.assists} max={10} />
                  <td className="px-2 py-2">
                    <input
                      type="checkbox"
                      name={`cs_${r.id}`}
                      defaultChecked={r.cleanSheet ?? false}
                      aria-label={`Čisté konto – ${r.name}`}
                      className="size-4 accent-primary"
                    />
                  </td>
                  <StatInput name={`yellow_${r.id}`} label="Žlté karty" value={r.yellow} max={2} />
                  <StatInput name={`red_${r.id}`} label="Červené karty" value={r.red} max={1} />
                  <td className="px-3 py-2 text-right font-mono font-semibold">{r.points ?? '—'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex justify-end border-t p-4">
          <Button type="submit">Uložiť štatistiky</Button>
        </div>
      </form>
    </main>
  )
}

function StatInput({
  name,
  label,
  value,
  max,
}: {
  name: string
  label: string
  value: number | null
  max: number
}) {
  return (
    <td className="px-2 py-2">
      <input
        type="number"
        name={name}
        min={0}
        max={max}
        defaultValue={value ?? 0}
        aria-label={label}
        className="h-8 w-14 rounded-md border bg-background px-2 font-mono"
      />
    </td>
  )
}
