import { ArrowLeft } from 'lucide-react'
import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'
import { deleteGroup, leaveGroup, regenerateGroupCode } from '@/app/actions/groups'
import { CopyCodeButton } from '@/components/copy-code-button'
import { Button } from '@/components/ui/button'
import { getGroupForMember, getLeaderboard, getLeague, getMyTeam, getSession } from '@/lib/queries'
import { cn } from '@/lib/utils'

export default async function GroupPage({
  params,
}: {
  params: Promise<{ liga: string; id: string }>
}) {
  const { liga, id } = await params
  const groupId = Number.parseInt(id, 10)
  if (!Number.isInteger(groupId)) notFound()

  const league = await getLeague(liga)
  const session = await getSession()
  if (!session?.user) redirect('/sign-in')

  const group = await getGroupForMember(groupId, league.id)
  if (!group) notFound()

  const [rows, myTeam] = await Promise.all([
    getLeaderboard(league.id, 100, group.id),
    getMyTeam(league.id),
  ])
  const isOwner = group.ownerUserId === session.user.id
  const base = `/liga/${liga}`

  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <Link
        href={`${base}/skupiny`}
        className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="size-4" aria-hidden />
        Moje skupiny
      </Link>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight text-balance">{group.name}</h1>
      <p className="mt-1 text-muted-foreground">
        Súkromná tabuľka · {league.name} · {rows.length} {rows.length === 1 ? 'člen' : 'členov'}
      </p>

      <section
        aria-labelledby="invite"
        className="mt-6 flex flex-wrap items-center gap-4 rounded-xl border bg-card p-5"
      >
        <div>
          <h2 id="invite" className="text-xs uppercase tracking-wider text-muted-foreground">
            Prístupový kód
          </h2>
          <p className="mt-1 font-mono text-3xl font-semibold tracking-[0.3em]">{group.code}</p>
        </div>
        <div className="ml-auto flex flex-wrap gap-2">
          <CopyCodeButton text={group.code} label="Kopírovať kód" />
          <CopyCodeButton
            path={`${base}/skupiny?kod=${group.code}`}
            label="Kopírovať odkaz"
            variant="default"
          />
        </div>
      </section>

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
      </div>

      <div className="mt-6 flex flex-wrap gap-2">
        {isOwner ? (
          <>
            <form action={regenerateGroupCode.bind(null, group.id, liga)}>
              <Button type="submit" variant="outline" size="sm">
                Vygenerovať nový kód
              </Button>
            </form>
            <form action={deleteGroup.bind(null, group.id, liga)}>
              <Button type="submit" variant="destructive" size="sm">
                Zrušiť skupinu
              </Button>
            </form>
          </>
        ) : (
          <form action={leaveGroup.bind(null, group.id, liga)}>
            <Button type="submit" variant="outline" size="sm">
              Opustiť skupinu
            </Button>
          </form>
        )}
      </div>
    </main>
  )
}
