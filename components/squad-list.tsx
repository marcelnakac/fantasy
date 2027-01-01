'use client'

import { X } from 'lucide-react'
import { ClubShirt } from '@/components/club-shirt'
import { PlayerLink } from '@/components/player-link'
import { Button } from '@/components/ui/button'
import {
  formatPrice,
  POSITION_LABEL,
  POSITION_LABEL_PLURAL,
  POSITIONS,
  SQUAD_LIMITS,
  type MarketPlayer,
} from '@/lib/game'

export function SquadList({
  leagueSlug,
  players,
  onRemove,
  disabled,
}: {
  leagueSlug: string
  players: MarketPlayer[]
  onRemove: (id: number) => void
  disabled: boolean
}) {
  return (
    <section aria-labelledby="squad-heading" className="rounded-xl border bg-card">
      <h2 id="squad-heading" className="border-b px-4 py-3 font-semibold">
        Tvoj káder
      </h2>
      <div className="divide-y">
        {POSITIONS.map((pos) => {
          const inPos = players.filter((p) => p.position === pos)
          const empty = SQUAD_LIMITS[pos] - inPos.length
          return (
            <div key={pos} className="px-4 py-3">
              <p className="mb-2 text-xs font-medium uppercase tracking-wider text-muted-foreground">
                {POSITION_LABEL_PLURAL[pos]} ({inPos.length}/{SQUAD_LIMITS[pos]})
              </p>
              <ul className="flex flex-col gap-1.5">
                {inPos.map((p) => (
                  <li key={p.id} className="flex items-center gap-2">
                    <ClubShirt color={p.clubColor} goalkeeper={pos === 'GK'} className="size-6" />
                    <div className="min-w-0 flex-1">
                      <PlayerLink
                        leagueSlug={leagueSlug}
                        id={p.id}
                        name={p.name}
                        className="block truncate text-sm font-medium"
                      />
                      <p className="truncate text-xs text-muted-foreground">{p.clubShort}</p>
                    </div>
                    <span className="font-mono text-xs">{formatPrice(p.price)}</span>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-7"
                      disabled={disabled}
                      onClick={() => onRemove(p.id)}
                      aria-label={`Predať ${p.name}`}
                    >
                      <X className="size-4" aria-hidden />
                    </Button>
                  </li>
                ))}
                {Array.from({ length: Math.max(0, empty) }).map((_, i) => (
                  <li
                    key={`empty-${i}`}
                    className="rounded-md border border-dashed px-3 py-1.5 text-sm text-muted-foreground"
                  >
                    Voľné miesto – {POSITION_LABEL[pos].toLowerCase()}
                  </li>
                ))}
              </ul>
            </div>
          )
        })}
      </div>
    </section>
  )
}
