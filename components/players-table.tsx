'use client'

import { ClubLogo } from '@/components/club-logo'
import { ClubShirt } from '@/components/club-shirt'
import { PlayerLink } from '@/components/player-link'
import { usePlayerFilters } from '@/components/player-market'
import { formatPrice, POSITION_LABEL, type MarketPlayer } from '@/lib/game'

export function PlayersTable({ leagueSlug, players }: { leagueSlug: string; players: MarketPlayer[] }) {
  const { filtered, controls } = usePlayerFilters(players)

  return (
    <div className="mt-6 rounded-xl border bg-card">
      <div className="border-b p-4">{controls}</div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="text-left text-xs uppercase tracking-wider text-muted-foreground">
            <tr className="border-b">
              <th scope="col" className="px-4 py-3 font-medium">Hráč</th>
              <th scope="col" className="px-4 py-3 font-medium">Pozícia</th>
              <th scope="col" className="px-4 py-3 text-right font-medium">Cena</th>
              <th scope="col" className="px-4 py-3 text-right font-medium">Posl. kolo</th>
              <th scope="col" className="px-4 py-3 text-right font-medium">Body</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {filtered.slice(0, 150).map((p) => (
              <tr key={p.id} className="hover:bg-muted/50">
                <td className="px-4 py-2.5">
                  <div className="flex items-center gap-3">
                    <ClubShirt color={p.clubColor} goalkeeper={p.position === 'GK'} className="size-7" />
                    <div className="min-w-0">
                      <PlayerLink
                        leagueSlug={leagueSlug}
                        id={p.id}
                        name={p.name}
                        className="block truncate font-medium"
                      />
                      <p className="flex items-center gap-1.5 truncate text-xs text-muted-foreground">
                        {p.clubLogo && <ClubLogo logoUrl={p.clubLogo} color={p.clubColor} name={p.clubName} className="size-4" />}
                        <span className="truncate">{p.clubName}</span>
                      </p>
                    </div>
                  </div>
                </td>
                <td className="px-4 py-2.5 text-muted-foreground">{POSITION_LABEL[p.position]}</td>
                <td className="px-4 py-2.5 text-right font-mono">{formatPrice(p.price)}</td>
                <td className="px-4 py-2.5 text-right font-mono">{p.lastPoints}</td>
                <td className="px-4 py-2.5 text-right font-mono font-semibold">{p.totalPoints}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {filtered.length === 0 && (
          <p className="px-4 py-10 text-center text-sm text-muted-foreground">
            Žiadny hráč nezodpovedá filtru.
          </p>
        )}
      </div>
    </div>
  )
}
