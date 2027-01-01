import Link from 'next/link'
import type { Metadata } from 'next'
import { MainNav } from '@/components/main-nav'
import { isAdminEmail } from '@/lib/admin'
import { getLeague, getSession } from '@/lib/queries'
import { getLastResultsUpdate } from '@/lib/sync/results'

export async function generateMetadata({
  params,
}: {
  params: Promise<{ liga: string }>
}): Promise<Metadata> {
  const league = await getLeague((await params).liga)
  return { title: { default: `Fantasy ${league.name}`, template: `%s · Fantasy ${league.name}` } }
}

export default async function LeagueLayout({
  children,
  params,
}: {
  children: React.ReactNode
  params: Promise<{ liga: string }>
}) {
  const league = await getLeague((await params).liga)
  const session = await getSession()
  const lastUpdate = await getLastResultsUpdate(league.id)
  const base = `/liga/${league.slug}`

  const links = [
    { href: base, label: 'Prehľad', exact: true },
    { href: `${base}/tim`, label: 'Môj tím' },
    { href: `${base}/hraci`, label: 'Hráči' },
    { href: `${base}/program`, label: 'Program' },
    { href: `${base}/tabulka`, label: 'Tabuľka' },
    { href: `${base}/skupiny`, label: 'Moje skupiny' },
    ...(isAdminEmail(session?.user.email) ? [{ href: `${base}/admin`, label: 'Admin' }] : []),
  ]

  return (
    <>
      <div className="border-t border-primary-foreground/10 bg-primary text-primary-foreground">
        <div className="mx-auto flex max-w-6xl items-center gap-4 px-4 py-2">
          <Link href="/" className="shrink-0 text-xs text-primary-foreground/70 hover:text-primary-foreground">
            Všetky súťaže
          </Link>
          <span className="shrink-0 rounded bg-accent px-2 py-0.5 font-mono text-xs font-semibold text-accent-foreground">
            {league.name}
          </span>
          <MainNav links={links} />
        </div>
      </div>
      {children}
      {lastUpdate && (
        <p className="mx-auto max-w-6xl px-4 pb-6 text-xs text-muted-foreground">
          Výsledky naposledy aktualizované:{' '}
          {new Intl.DateTimeFormat('sk-SK', {
            dateStyle: 'medium',
            timeStyle: 'short',
            timeZone: 'Europe/Bratislava',
          }).format(lastUpdate)}
        </p>
      )}
    </>
  )
}
