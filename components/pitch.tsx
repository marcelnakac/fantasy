'use client'

import { ClubShirt } from '@/components/club-shirt'
import { PlayerLink } from '@/components/player-link'
import { POSITION_SHORT, POSITIONS, type MarketPlayer } from '@/lib/game'
import { cn } from '@/lib/utils'

export function Pitch({
  leagueSlug,
  players,
  starters,
  captainId,
  selectedId,
  onSelect,
}: {
  leagueSlug: string
  players: MarketPlayer[]
  starters: number[]
  captainId: number | null
  selectedId: number | null
  onSelect: (id: number) => void
}) {
  const startingXI = players.filter((p) => starters.includes(p.id))
  const bench = players
    .filter((p) => !starters.includes(p.id))
    .sort((a, b) => POSITIONS.indexOf(a.position) - POSITIONS.indexOf(b.position))

  if (players.length === 0) {
    return (
      <div className="flex aspect-[4/3] items-center justify-center rounded-xl bg-pitch p-6 text-center text-primary-foreground/90">
        Tvoj káder je prázdny. Prejdi na záložku Prestupy a vyber hráčov.
      </div>
    )
  }

  return (
    <div className="overflow-hidden rounded-xl border">
      <div
        className="relative flex flex-col justify-between gap-4 bg-pitch px-2 py-6 sm:py-8"
        style={{
          backgroundImage:
            'repeating-linear-gradient(180deg, transparent 0 56px, var(--pitch-dark) 56px 112px)',
        }}
      >
        <div
          aria-hidden
          className="pointer-events-none absolute inset-3 rounded-sm border-2 border-white/30"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute left-1/2 top-3 h-14 w-1/3 -translate-x-1/2 border-2 border-t-0 border-white/30"
        />
        {POSITIONS.map((pos) => {
          const row = startingXI.filter((p) => p.position === pos)
          return (
            <ul key={pos} className="relative flex min-h-24 justify-center gap-1 sm:gap-4">
              {row.map((p) => (
                <li key={p.id}>
                  <PitchPlayer
                    leagueSlug={leagueSlug}
                    player={p}
                    captain={captainId === p.id}
                    selected={selectedId === p.id}
                    onClick={() => onSelect(p.id)}
                  />
                </li>
              ))}
            </ul>
          )
        })}
      </div>
      <div className="bg-secondary px-2 py-4">
        <p className="mb-2 text-center text-xs font-medium uppercase tracking-wider text-muted-foreground">
          Lavička
        </p>
        <ul className="flex justify-center gap-1 sm:gap-4">
          {bench.map((p) => (
            <li key={p.id}>
              <PitchPlayer
                leagueSlug={leagueSlug}
                player={p}
                captain={false}
                selected={selectedId === p.id}
                onClick={() => onSelect(p.id)}
                bench
              />
            </li>
          ))}
        </ul>
      </div>
    </div>
  )
}

function PitchPlayer({
  leagueSlug,
  player,
  captain,
  selected,
  onClick,
  bench,
}: {
  leagueSlug: string
  player: MarketPlayer
  captain: boolean
  selected: boolean
  onClick: () => void
  bench?: boolean
}) {
  const surname = player.name.split(' ').slice(1).join(' ') || player.name
  return (
    <div
      className={cn(
        'relative flex w-[4.5rem] flex-col items-center rounded-lg p-1 transition-transform hover:-translate-y-0.5 sm:w-24',
        selected && 'bg-accent/40 ring-2 ring-accent',
      )}
    >
      {captain && (
        <span className="pointer-events-none absolute right-1 top-0 z-10 flex size-5 items-center justify-center rounded-full bg-foreground font-mono text-[10px] font-bold text-background">
          C
        </span>
      )}
      <button
        type="button"
        onClick={onClick}
        aria-pressed={selected}
        aria-label={`Vybrať hráča ${player.name}, ${player.clubName}${captain ? ', kapitán' : ''}`}
        className="rounded-md focus-visible:outline-2 focus-visible:outline-accent"
      >
        <ClubShirt
          color={player.clubColor}
          goalkeeper={player.position === 'GK'}
          className="size-10 text-black/60 sm:size-12"
        />
      </button>
      <PlayerLink
        leagueSlug={leagueSlug}
        id={player.id}
        name={player.name}
        className={cn(
          'mt-1 block w-full truncate rounded-t bg-white px-1 text-center text-[11px] font-semibold text-foreground sm:text-xs',
          bench && 'bg-card',
        )}
      >
        {surname}
      </PlayerLink>
      <span
        onClick={onClick}
        aria-hidden
        className="w-full cursor-pointer rounded-b bg-primary px-1 text-center font-mono text-[10px] text-primary-foreground sm:text-[11px]"
      >
        {player.clubShort} · {POSITION_SHORT[player.position]}
      </span>
    </div>
  )
}
