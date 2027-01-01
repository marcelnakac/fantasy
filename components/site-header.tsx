import Link from 'next/link'
import { Button } from '@/components/ui/button'
import { SignOutButton } from '@/components/sign-out-button'
import { MainNav } from '@/components/main-nav'
import { MyTeamsMenu, type MyTeamItem } from '@/components/my-teams-menu'
import { getLeagues, getMyTeams, getSession } from '@/lib/queries'

export async function SiteHeader() {
  const session = await getSession()
  const [myTeams, leagues] = session?.user
    ? await Promise.all([getMyTeams(), getLeagues()])
    : [[], []]

  const leagueById = new Map(leagues.map((l) => [l.id, l]))
  const teams: MyTeamItem[] = myTeams.flatMap((t) => {
    const league = leagueById.get(t.leagueId)
    return league
      ? [
          {
            teamId: t.id,
            teamName: t.name,
            leagueSlug: league.slug,
            leagueName: league.name,
            groupName: league.groupName,
          },
        ]
      : []
  })

  const links = [
    { href: '/', label: 'Súťaže', exact: true },
    { href: '/pravidla', label: 'Pravidlá' },
  ]

  return (
    <header className="sticky top-0 z-40 bg-primary text-primary-foreground">
      <div className="mx-auto flex h-14 max-w-6xl items-center gap-4 px-4">
        <Link href="/" className="flex items-center gap-2 font-semibold tracking-tight">
          <span className="flex size-8 items-center justify-center rounded-md bg-accent font-mono text-sm font-bold text-accent-foreground">
            V
          </span>
          <span className="hidden sm:inline">Fantasy liga</span>
        </Link>
        <MainNav links={links} />
        <MyTeamsMenu teams={teams} signedIn={Boolean(session?.user)} />
        <div className="ml-auto flex items-center gap-2">
          {session?.user ? (
            <>
              <Link
                href="/ucet"
                className="hidden text-sm text-primary-foreground/75 hover:text-primary-foreground hover:underline md:inline"
              >
                {session.user.name}
              </Link>
              <SignOutButton />
            </>
          ) : (
            <>
              <Button
                nativeButton={false}
                render={<Link href="/sign-in" />}
                variant="ghost"
                size="sm"
                className="text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground"
              >
                Prihlásiť
              </Button>
              <Button
                nativeButton={false}
                render={<Link href="/sign-up" />}
                size="sm"
                className="bg-accent text-accent-foreground hover:bg-accent/90"
              >
                Registrácia
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  )
}
