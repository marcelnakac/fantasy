'use client'

import Link from 'next/link'
import { Popover } from '@base-ui/react/popover'
import { ArrowRightIcon, ChevronDownIcon, PlusIcon, TrophyIcon } from 'lucide-react'

export type MyTeamItem = {
  teamId: number
  teamName: string
  leagueSlug: string
  leagueName: string
  groupName: string
}

export function MyTeamsMenu({
  teams,
  signedIn,
}: {
  teams: MyTeamItem[]
  signedIn: boolean
}) {
  return (
    <Popover.Root>
      <Popover.Trigger className="flex shrink-0 items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-sm font-semibold text-accent-foreground shadow-sm transition-colors hover:bg-accent/90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-foreground">
        <TrophyIcon className="size-4" aria-hidden />
        <span>
          <span className="sm:hidden">Moje ligy</span>
          <span className="hidden sm:inline">Moje Fantasy Ligy</span>
        </span>
        {teams.length > 0 && (
          <span className="flex size-5 items-center justify-center rounded-full bg-accent-foreground font-mono text-xs text-accent">
            {teams.length}
          </span>
        )}
        <ChevronDownIcon className="size-4" aria-hidden />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner side="bottom" align="start" sideOffset={10} className="z-50">
          <Popover.Popup className="w-[min(26rem,calc(100vw-1.5rem))] origin-top rounded-xl border bg-popover p-3 text-popover-foreground shadow-xl outline-none transition-[opacity,transform] data-[ending-style]:scale-95 data-[ending-style]:opacity-0 data-[starting-style]:scale-95 data-[starting-style]:opacity-0">
            <Popover.Title className="px-1 pb-2 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              Moje Fantasy Ligy
            </Popover.Title>

            {!signedIn ? (
              <div className="rounded-lg border border-dashed p-4 text-center">
                <p className="text-sm text-muted-foreground">
                  Prihlás sa, aby si videl svoje tímy a mohol ich upravovať.
                </p>
                <Link
                  href="/sign-in"
                  className="mt-3 inline-flex h-10 items-center justify-center rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
                >
                  Prihlásiť sa
                </Link>
              </div>
            ) : teams.length === 0 ? (
              <div className="rounded-lg border border-dashed p-4 text-center">
                <p className="text-sm text-muted-foreground">
                  Zatiaľ nemáš žiadny tím. Vyber si súťaž a vytvor si ho.
                </p>
                <Link
                  href="/"
                  className="mt-3 inline-flex h-10 items-center justify-center rounded-lg bg-primary px-5 text-sm font-semibold text-primary-foreground hover:bg-primary/90"
                >
                  Vybrať súťaž
                </Link>
              </div>
            ) : (
              <ul className="flex max-h-[min(28rem,70dvh)] flex-col gap-2 overflow-y-auto">
                {teams.map((team) => (
                  <li key={team.teamId}>
                    <Link
                      href={`/liga/${team.leagueSlug}/tim`}
                      className="group flex items-center gap-3 rounded-lg border bg-card p-3 transition-colors hover:border-primary hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary"
                    >
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="truncate text-base font-semibold">{team.teamName}</span>
                        <span className="truncate text-sm text-muted-foreground">
                          {team.leagueName} · {team.groupName}
                        </span>
                      </span>
                      <span className="flex shrink-0 items-center gap-1.5 rounded-md bg-primary px-3 py-2 text-sm font-semibold text-primary-foreground">
                        Môj tím
                        <ArrowRightIcon
                          className="size-4 transition-transform group-hover:translate-x-0.5"
                          aria-hidden
                        />
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}

            {signedIn && teams.length > 0 && (
              <Link
                href="/"
                className="mt-2 flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-muted-foreground hover:bg-secondary hover:text-foreground"
              >
                <PlusIcon className="size-4" aria-hidden />
                Pridať tím v ďalšej súťaži
              </Link>
            )}
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  )
}
