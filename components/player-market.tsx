'use client'

import { Plus } from 'lucide-react'
import { useMemo, useState } from 'react'
import { ClubLogo } from '@/components/club-logo'
import { ClubShirt } from '@/components/club-shirt'
import { PlayerLink } from '@/components/player-link'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { formatPrice, POSITION_LABEL_PLURAL, POSITIONS, type MarketPlayer, type Position } from '@/lib/game'

type Sort = 'points' | 'price-desc' | 'price-asc' | 'name'

export function usePlayerFilters(players: MarketPlayer[]) {
  const [query, setQuery] = useState('')
  const [position, setPosition] = useState<Position | 'all'>('all')
  const [clubId, setClubId] = useState<string>('all')
  const [sort, setSort] = useState<Sort>('points')

  const clubs = useMemo(() => {
    const map = new Map<number, string>()
    for (const p of players) map.set(p.clubId, p.clubName)
    return [...map.entries()].sort((a, b) => a[1].localeCompare(b[1], 'sk'))
  }, [players])

  const filtered = useMemo(() => {
    const q = query.trim().toLocaleLowerCase('sk')
    const list = players.filter(
      (p) =>
        (position === 'all' || p.position === position) &&
        (clubId === 'all' || String(p.clubId) === clubId) &&
        (!q || p.name.toLocaleLowerCase('sk').includes(q)),
    )
    return list.sort((a, b) => {
      if (sort === 'price-desc') return b.price - a.price
      if (sort === 'price-asc') return a.price - b.price
      if (sort === 'name') return a.name.localeCompare(b.name, 'sk')
      return b.totalPoints - a.totalPoints
    })
  }, [players, query, position, clubId, sort])

  const controls = (
    <div className="grid grid-cols-2 gap-2 md:grid-cols-4">
      <Input
        type="search"
        placeholder="Hľadať hráča…"
        aria-label="Hľadať hráča"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        className="col-span-2 md:col-span-1"
      />
      <Select value={position} onValueChange={(v) => setPosition(v as Position | 'all')}>
        <SelectTrigger aria-label="Pozícia" className="w-full">
          <SelectValue>
            {(v: string) => (v === 'all' ? 'Všetky pozície' : POSITION_LABEL_PLURAL[v as Position])}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Všetky pozície</SelectItem>
          {POSITIONS.map((p) => (
            <SelectItem key={p} value={p}>
              {POSITION_LABEL_PLURAL[p]}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select value={clubId} onValueChange={(v) => setClubId(v ?? 'all')}>
        <SelectTrigger aria-label="Klub" className="w-full">
          <SelectValue>
            {(v: string) => (v === 'all' ? 'Všetky kluby' : (clubs.find(([id]) => String(id) === v)?.[1] ?? v))}
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="all">Všetky kluby</SelectItem>
          {clubs.map(([id, name]) => (
            <SelectItem key={id} value={String(id)}>
              {name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
      <Select value={sort} onValueChange={(v) => setSort(v as Sort)}>
        <SelectTrigger aria-label="Zoradiť" className="w-full">
          <SelectValue>
            {(v: string) =>
              ({ points: 'Najviac bodov', 'price-desc': 'Najdrahší', 'price-asc': 'Najlacnejší', name: 'Podľa mena' })[v] ?? v
            }
          </SelectValue>
        </SelectTrigger>
        <SelectContent>
          <SelectItem value="points">Najviac bodov</SelectItem>
          <SelectItem value="price-desc">Najdrahší</SelectItem>
          <SelectItem value="price-asc">Najlacnejší</SelectItem>
          <SelectItem value="name">Podľa mena</SelectItem>
        </SelectContent>
      </Select>
    </div>
  )

  return { filtered, controls }
}

export function PlayerMarket({
  leagueSlug,
  players,
  canAdd,
  onAdd,
  disabled,
}: {
  leagueSlug: string
  players: MarketPlayer[]
  canAdd: (p: MarketPlayer) => string | null
  onAdd: (p: MarketPlayer) => void
  disabled: boolean
}) {
  const { filtered, controls } = usePlayerFilters(players)

  return (
    <section aria-labelledby="market-heading" className="flex flex-col rounded-xl border bg-card">
      <div className="border-b p-4">
        <h2 id="market-heading" className="mb-3 font-semibold">
          Trh hráčov
        </h2>
        {controls}
      </div>
      <ul className="max-h-[36rem] divide-y overflow-y-auto">
        {filtered.map((p) => {
          const reason = canAdd(p)
          return (
            <li key={p.id} className="flex items-center gap-3 px-4 py-2.5">
              <ClubShirt color={p.clubColor} goalkeeper={p.position === 'GK'} className="size-7" />
              <div className="min-w-0 flex-1">
                <PlayerLink
                  leagueSlug={leagueSlug}
                  id={p.id}
                  name={p.name}
                  className="block truncate text-sm font-medium"
                />
                <p className="flex items-center gap-1.5 truncate text-xs text-muted-foreground">
                  {p.clubLogo && <ClubLogo logoUrl={p.clubLogo} color={p.clubColor} name={p.clubName} className="size-4" />}
                  {p.clubShort} · {p.position === 'GK' ? 'BRA' : p.position === 'DEF' ? 'OBR' : p.position === 'MID' ? 'ZÁL' : 'ÚTO'}
                </p>
              </div>
              <div className="text-right">
                <p className="font-mono text-sm font-semibold">{p.totalPoints} b.</p>
                <p className="font-mono text-xs text-muted-foreground">{formatPrice(p.price)}</p>
              </div>
              <Button
                size="sm"
                variant={reason ? 'outline' : 'default'}
                disabled={disabled || !!reason}
                onClick={() => onAdd(p)}
                className="w-28 shrink-0"
                aria-label={reason ? `${p.name}: ${reason}` : `Kúpiť ${p.name}`}
              >
                {reason ?? (
                  <>
                    <Plus className="size-4" aria-hidden />
                    Kúpiť
                  </>
                )}
              </Button>
            </li>
          )
        })}
        {filtered.length === 0 && (
          <li className="px-4 py-10 text-center text-sm text-muted-foreground">
            Žiadny hráč nezodpovedá filtru.
          </li>
        )}
      </ul>
    </section>
  )
}
