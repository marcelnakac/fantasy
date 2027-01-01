import Link from 'next/link'
import { ClubLogo } from '@/components/club-logo'
import { formatKickoff, type FixtureRow as Fixture } from '@/lib/queries'
import { cn } from '@/lib/utils'

export function FixtureRow({ leagueSlug, fixture, highlightClubId }: { leagueSlug: string; fixture: Fixture; highlightClubId?: number }) {
  const played = fixture.homeScore !== null && fixture.awayScore !== null
  const forfeited = fixture.status === 'KONTUMOVANY'

  return (
    <li className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 px-4 py-3 text-sm sm:grid-cols-[7.5rem_1fr_auto_1fr]">
      <p className="col-span-3 text-xs text-muted-foreground sm:col-span-1">
        {formatKickoff(fixture.kickoff)}
        {forfeited && ' · kontumovaný'}
      </p>
      <TeamName
        leagueSlug={leagueSlug}
        id={fixture.homeId}
        name={fixture.homeName}
        color={fixture.homeColor}
        logoUrl={fixture.homeLogo}
        highlight={highlightClubId === fixture.homeId}
        align="right"
      />
      {played ? (
        <Link
          href={`/liga/${leagueSlug}/zapas/${fixture.id}`}
          aria-label={`Detail zápasu: ${fixture.homeName} ${fixture.homeScore} : ${fixture.awayScore} ${fixture.awayName}`}
          className="min-w-16 rounded-md bg-primary px-2 py-1 text-center font-mono text-sm font-semibold text-primary-foreground hover:opacity-85"
        >
          {fixture.homeScore} : {fixture.awayScore}
        </Link>
      ) : (
        <span className="min-w-16 rounded-md bg-muted px-2 py-1 text-center font-mono text-sm text-muted-foreground">
          vs
        </span>
      )}
      <TeamName
        leagueSlug={leagueSlug}
        id={fixture.awayId}
        name={fixture.awayName}
        color={fixture.awayColor}
        logoUrl={fixture.awayLogo}
        highlight={highlightClubId === fixture.awayId}
        align="left"
      />
    </li>
  )
}

function TeamName({
  leagueSlug,
  id,
  name,
  color,
  logoUrl,
  highlight,
  align,
}: {
  leagueSlug: string
  id: number
  name: string
  color: string
  logoUrl: string | null
  highlight: boolean
  align: 'left' | 'right'
}) {
  return (
    <Link
      href={`/liga/${leagueSlug}/program?klub=${id}`}
      className={cn(
        'flex min-w-0 items-center gap-2 hover:underline',
        align === 'right' && 'flex-row-reverse text-right',
        highlight && 'font-semibold',
      )}
    >
      <ClubLogo logoUrl={logoUrl} color={color} name={name} className="size-6" />
      <span className="truncate">{name}</span>
    </Link>
  )
}
