import Link from 'next/link'
import { getLeaderboard, getLeague, getMyTeam } from '@/lib/queries'
import { cn } from '@/lib/utils'

export default async function LeaderboardPage({ params }: { params: Promise<{ liga: string }> }) {
  const { liga } = await params
  const league = await getLeague(liga)
  const [rows, myTeam] = await Promise.all([getLeaderboard(league.id), getMyTeam(league.id)])

  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="text-3xl font-semibold tracking-tight">Celková tabuľka</h1>
      <p className="mt-1 text-muted-foreground">
        Poradie všetkých manažérov podľa súčtu bodov. Chceš súkromnú tabuľku len s kamošmi?{' '}
        <Link href={`/liga/${liga}/skupiny`} className="font-medium text-primary hover:underline">
          Vytvor si skupinu
        </Link>
        .
      </p>
      <div className="mt-6 overflow-hidden rounded-xl border bg-card">
        <table className="w-full text-sm">
          <thead className="text-left text-xs uppercase tracking-wider text-muted-foreground">
            <tr className="border-b">
              <th scope="col" className="w-12 px-4 py-3 font-medium">#</th>
              <th scope="col" className="px-4 py-3 font-medium">Tím</th>
              <th scope="col" className="px-4 py-3 text-right font-medium">Posl. kolo</th>
              <th scope="col" className="px-4 py-3 text-right font-medium">Spolu</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {rows.map((row, i) => (
              <tr key={row.id} className={cn(myTeam?.id === row.id && 'bg-accent/25')}>
                <td className="px-4 py-3 font-mono text-muted-foreground">{i + 1}</td>
                <td className="px-4 py-3">
                  <p className="font-medium">{row.name}</p>
                  <p className="text-xs text-muted-foreground">{row.manager}</p>
                </td>
                <td className="px-4 py-3 text-right font-mono">{row.last}</td>
                <td className="px-4 py-3 text-right font-mono font-semibold">{row.total}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {rows.length === 0 && (
          <p className="px-4 py-10 text-center text-sm text-muted-foreground">
            Zatiaľ sa nikto nezapojil.
          </p>
        )}
      </div>
    </main>
  )
}
