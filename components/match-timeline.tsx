import { ArrowLeftRight, CircleSlash, Square } from 'lucide-react'
import type { ReactNode } from 'react'
import { PlayerLink } from '@/components/player-link'
import type { MatchEvent } from '@/lib/queries'
import { cn } from '@/lib/utils'

type Props = {
  leagueSlug: string
  events: MatchEvent[]
  homeId: number
  awayId: number
}

const isGoal = (e: MatchEvent) => e.eventType === 'goal'

function eventContent(e: MatchEvent, leagueSlug: string): { icon: ReactNode; label: string; body: ReactNode; muted?: boolean } {
  switch (e.eventType) {
    case 'goal':
      return {
        icon: <span aria-hidden="true">⚽</span>,
        label: e.detail === 'goal_penalty' ? 'Gól z pokutového kopu' : 'Gól',
        body: (
          <>
            <PlayerLink leagueSlug={leagueSlug} id={e.playerId} name={e.playerName} />
            {e.detail === 'goal_penalty' && <span className="text-muted-foreground"> (11 m)</span>}
          </>
        ),
      }
    case 'failed_goal':
      return {
        icon: <CircleSlash className="size-4 text-muted-foreground" aria-hidden="true" />,
        label: 'Nepremenená penalta',
        body: (
          <>
            <PlayerLink leagueSlug={leagueSlug} id={e.playerId} name={e.playerName} />
            <span className="text-muted-foreground"> (nepremenená penalta)</span>
          </>
        ),
      }
    case 'yellow_card':
      return {
        icon: <Square className="size-3.5 fill-yellow-400 text-yellow-400" aria-hidden="true" />,
        label: 'Žltá karta',
        body: <PlayerLink leagueSlug={leagueSlug} id={e.playerId} name={e.playerName} />,
      }
    case 'second_yellow_card':
      return {
        icon: (
          <span className="flex" aria-hidden="true">
            <Square className="size-3.5 fill-yellow-400 text-yellow-400" />
            <Square className="-ml-1.5 size-3.5 fill-red-600 text-red-600" />
          </span>
        ),
        label: 'Druhá žltá karta',
        body: <PlayerLink leagueSlug={leagueSlug} id={e.playerId} name={e.playerName} />,
      }
    case 'red_card':
      return {
        icon: <Square className="size-3.5 fill-red-600 text-red-600" aria-hidden="true" />,
        label: 'Červená karta',
        body: <PlayerLink leagueSlug={leagueSlug} id={e.playerId} name={e.playerName} />,
      }
    case 'substitution':
      return {
        icon: <ArrowLeftRight className="size-4 text-muted-foreground" aria-hidden="true" />,
        label: 'Striedanie',
        muted: true,
        body: (
          <>
            <PlayerLink leagueSlug={leagueSlug} id={e.relatedId} name={e.relatedName ?? '?'} />
            <span className="text-muted-foreground"> za </span>
            <PlayerLink leagueSlug={leagueSlug} id={e.playerId} name={e.playerName ?? '?'} />
          </>
        ),
      }
    default:
      return { icon: null, label: e.eventType, body: e.playerName }
  }
}

export function MatchTimeline({ leagueSlug, events, homeId, awayId }: Props) {
  if (events.length === 0) {
    return (
      <p className="px-4 py-10 text-center text-sm text-muted-foreground">
        Pre tento zápas nie sú k dispozícii žiadne udalosti.
      </p>
    )
  }

  let home = 0
  let away = 0
  const rows = events.map((e) => {
    if (isGoal(e)) {
      if (e.clubId === homeId) home++
      else if (e.clubId === awayId) away++
    }
    return { event: e, score: isGoal(e) ? `${home}:${away}` : null }
  })

  return (
    <ol className="divide-y">
      {rows.map(({ event, score }) => {
        const { icon, label, body, muted } = eventContent(event, leagueSlug)
        const isHome = event.clubId === homeId
        return (
          <li
            key={event.id}
            className={cn(
              'grid grid-cols-[1fr_3.5rem_1fr] items-center gap-2 px-3 py-2.5 text-sm sm:px-4',
              muted && 'bg-muted/30 text-xs sm:text-sm',
            )}
          >
            <div className={cn('flex items-center justify-end gap-2 text-right', !isHome && 'invisible')}>
              {isHome && (
                <>
                  <span className={cn('min-w-0', isGoal(event) && 'font-semibold')}>{body}</span>
                  <span className="shrink-0" title={label}>
                    {icon}
                  </span>
                </>
              )}
            </div>
            <div className="text-center">
              <span className="font-mono text-xs text-muted-foreground">{event.minute}&apos;</span>
              {score && <p className="font-mono text-xs font-semibold">{score}</p>}
            </div>
            <div className={cn('flex items-center gap-2', isHome && 'invisible')}>
              {!isHome && (
                <>
                  <span className="shrink-0" title={label}>
                    {icon}
                  </span>
                  <span className={cn('min-w-0', isGoal(event) && 'font-semibold')}>{body}</span>
                </>
              )}
            </div>
          </li>
        )
      })}
    </ol>
  )
}
