import { ChevronRight, Users } from 'lucide-react'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { CreateGroupForm, JoinGroupForm } from '@/components/group-forms'
import { Button } from '@/components/ui/button'
import { getLeague, getMyGroups, getMyTeam, getSession } from '@/lib/queries'

export const metadata = { title: 'Moje skupiny' }

export default async function GroupsPage({
  params,
  searchParams,
}: {
  params: Promise<{ liga: string }>
  searchParams: Promise<{ kod?: string }>
}) {
  const [{ liga }, { kod }] = await Promise.all([params, searchParams])
  const league = await getLeague(liga)
  const session = await getSession()
  if (!session?.user) redirect('/sign-in')

  const team = await getMyTeam(league.id)
  const base = `/liga/${liga}`

  if (!team) {
    return (
      <main className="mx-auto max-w-xl px-4 py-16 text-center">
        <Users className="mx-auto size-10 text-primary" aria-hidden />
        <h1 className="mt-4 text-3xl font-semibold tracking-tight text-balance">
          Najprv si vytvor tím
        </h1>
        <p className="mt-2 text-muted-foreground text-pretty">
          Do súkromných skupín sa pripájajú tímy. Vytvor si tím v súťaži {league.name} a potom si
          založ vlastnú skupinu alebo sa pripoj ku kamošom cez kód.
        </p>
        <Button nativeButton={false} render={<Link href={`${base}/tim`} />} size="lg" className="mt-6">
          Vytvoriť tím
        </Button>
      </main>
    )
  }

  const groups = await getMyGroups(league.id)

  return (
    <main className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="text-3xl font-semibold tracking-tight">Moje skupiny</h1>
      <p className="mt-1 text-muted-foreground text-pretty">
        Súkromné tabuľky len pre tvojich kamošov. Celková tabuľka súťaže zostáva pre všetkých.
      </p>

      <section aria-labelledby="my-groups" className="mt-6">
        <h2 id="my-groups" className="sr-only">
          Skupiny, v ktorých si
        </h2>
        {groups.length === 0 ? (
          <p className="rounded-xl border border-dashed bg-card px-5 py-10 text-center text-sm text-muted-foreground">
            Zatiaľ nie si v žiadnej skupine. Založ si novú alebo zadaj kód od kamoša.
          </p>
        ) : (
          <ul className="divide-y overflow-hidden rounded-xl border bg-card">
            {groups.map((g) => (
              <li key={g.id}>
                <Link
                  href={`${base}/skupiny/${g.id}`}
                  className="flex items-center gap-4 px-5 py-4 transition-colors hover:bg-muted/60"
                >
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold">{g.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {g.memberCount} {g.memberCount === 1 ? 'člen' : g.memberCount < 5 ? 'členovia' : 'členov'}
                      {g.ownerUserId === session.user.id ? ' · si zakladateľ' : ''}
                    </p>
                  </div>
                  {g.myRank && (
                    <div className="text-right">
                      <p className="text-xs text-muted-foreground">Tvoje poradie</p>
                      <p className="font-mono text-xl font-semibold">{g.myRank}.</p>
                    </div>
                  )}
                  <ChevronRight className="size-4 text-muted-foreground" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <div className="mt-8 grid gap-6 md:grid-cols-2">
        <section aria-labelledby="join-group" className="rounded-xl border bg-card p-6">
          <h2 id="join-group" className="text-lg font-semibold">
            Pripojiť sa kódom
          </h2>
          <p className="mb-4 mt-1 text-sm text-muted-foreground">
            Zadaj 6-miestny kód, ktorý ti poslal zakladateľ skupiny.
          </p>
          <JoinGroupForm leagueSlug={liga} defaultCode={kod} />
        </section>
        <section aria-labelledby="create-group" className="rounded-xl border bg-card p-6">
          <h2 id="create-group" className="text-lg font-semibold">
            Založiť novú skupinu
          </h2>
          <p className="mb-4 mt-1 text-sm text-muted-foreground">
            Vygenerujeme ti kód, ktorý pošleš kamošom.
          </p>
          <CreateGroupForm leagueSlug={liga} />
        </section>
      </div>
    </main>
  )
}
