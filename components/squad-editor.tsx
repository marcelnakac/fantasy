'use client'

import { useMemo, useState, useTransition } from 'react'
import { toast } from 'sonner'
import { saveSelection } from '@/app/actions/team'
import { Pitch } from '@/components/pitch'
import { PlayerLink } from '@/components/player-link'
import { PlayerMarket } from '@/components/player-market'
import { SquadList } from '@/components/squad-list'
import { Button } from '@/components/ui/button'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import {
  BUDGET,
  countBy,
  formatPrice,
  MAX_PER_CLUB,
  POSITIONS,
  SQUAD_LIMITS,
  SQUAD_SIZE,
  STARTER_MAX,
  STARTER_MIN,
  STARTERS,
  validateSelection,
  type MarketPlayer,
  type SquadSelection,
} from '@/lib/game'
import { cn } from '@/lib/utils'

export function SquadEditor({
  leagueSlug,
  players,
  initial,
  locked,
  gameweekLabel,
}: {
  leagueSlug: string
  players: MarketPlayer[]
  initial: SquadSelection
  locked: boolean
  gameweekLabel: string
}) {
  const playersById = useMemo(() => new Map(players.map((p) => [p.id, p])), [players])
  const [squad, setSquad] = useState<number[]>(initial.squad)
  const [starters, setStarters] = useState<number[]>(initial.starters)
  const [captainId, setCaptainId] = useState<number | null>(initial.captainId)
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [saving, startSaving] = useTransition()

  const squadPlayers = squad.map((id) => playersById.get(id)!).filter(Boolean)
  const spent = squadPlayers.reduce((sum, p) => sum + p.price, 0)
  const remaining = BUDGET - spent
  const clubCounts = countBy(squadPlayers, (p) => p.clubId)
  const posCounts = countBy(squadPlayers, (p) => p.position)

  const dirty =
    JSON.stringify([[...squad].sort(), [...starters].sort(), captainId]) !==
    JSON.stringify([[...initial.squad].sort(), [...initial.starters].sort(), initial.captainId])

  function canAdd(p: MarketPlayer): string | null {
    if (squad.includes(p.id)) return 'V kádri'
    if ((posCounts.get(p.position) ?? 0) >= SQUAD_LIMITS[p.position]) return 'Pozícia plná'
    if ((clubCounts.get(p.clubId) ?? 0) >= MAX_PER_CLUB) return `Max ${MAX_PER_CLUB} z klubu`
    if (p.price > remaining) return 'Málo peňazí'
    return null
  }

  function addPlayer(p: MarketPlayer) {
    if (canAdd(p)) return
    setSquad((s) => [...s, p.id])
    const starterPos = countBy(
      starters.map((id) => playersById.get(id)!),
      (x) => x.position,
    )
    if (
      starters.length < STARTERS &&
      (starterPos.get(p.position) ?? 0) < STARTER_MAX[p.position]
    ) {
      setStarters((s) => [...s, p.id])
    }
  }

  function removePlayer(id: number) {
    setSquad((s) => s.filter((x) => x !== id))
    setStarters((s) => s.filter((x) => x !== id))
    if (captainId === id) setCaptainId(null)
    if (selectedId === id) setSelectedId(null)
  }

  function handlePitchClick(id: number) {
    if (selectedId === null || selectedId === id) {
      setSelectedId(selectedId === id ? null : id)
      return
    }
    const aStarter = starters.includes(selectedId)
    const bStarter = starters.includes(id)
    if (aStarter === bStarter) {
      setSelectedId(id)
      return
    }
    const out = aStarter ? selectedId : id
    const inn = aStarter ? id : selectedId
    const next = starters.filter((x) => x !== out).concat(inn)
    const pos = countBy(
      next.map((x) => playersById.get(x)!),
      (x) => x.position,
    )
    const invalid = POSITIONS.find((p) => {
      const c = pos.get(p) ?? 0
      return c < STARTER_MIN[p] || c > STARTER_MAX[p]
    })
    if (invalid && next.length === STARTERS) {
      toast.error('Táto výmena by vytvorila neplatnú formáciu.')
      return
    }
    setStarters(next)
    if (captainId === out) setCaptainId(inn)
    setSelectedId(null)
  }

  function save() {
    const selection = { squad, starters, captainId }
    const error = validateSelection(selection, playersById)
    if (error) {
      toast.error(error)
      return
    }
    startSaving(async () => {
      const res = await saveSelection(leagueSlug, selection)
      if (res?.error) toast.error(res.error)
      else if (res?.success) toast.success(res.success)
    })
  }

  function reset() {
    setSquad(initial.squad)
    setStarters(initial.starters)
    setCaptainId(initial.captainId)
    setSelectedId(null)
  }

  const selected = selectedId ? playersById.get(selectedId) : null

  return (
    <div className="mt-8">
      <div className="sticky top-14 z-30 -mx-4 flex flex-wrap items-center gap-x-6 gap-y-2 border-b bg-background/95 px-4 py-3 backdrop-blur">
        <Stat label="Hráči" value={`${squad.length}/${SQUAD_SIZE}`} />
        <Stat label="Zostava" value={`${starters.length}/${STARTERS}`} />
        <Stat
          label="Zostatok"
          value={formatPrice(remaining)}
          className={remaining < 0 ? 'text-destructive' : undefined}
        />
        <Stat
          label="Kapitán"
          value={captainId ? playersById.get(captainId)?.name.split(' ').at(-1) ?? '—' : '—'}
        />
        <div className="ml-auto flex gap-2">
          <Button variant="outline" size="sm" onClick={reset} disabled={!dirty || saving}>
            Zrušiť zmeny
          </Button>
          <Button size="sm" onClick={save} disabled={locked || saving || !dirty}>
            {saving ? 'Ukladám…' : `Uložiť pre ${gameweekLabel}`}
          </Button>
        </div>
      </div>

      <Tabs defaultValue={squad.length < SQUAD_SIZE ? 'transfers' : 'lineup'} className="mt-6">
        <TabsList>
          <TabsTrigger value="lineup">Zostava</TabsTrigger>
          <TabsTrigger value="transfers">Prestupy</TabsTrigger>
        </TabsList>

        <TabsContent value="lineup" className="mt-4">
          <div className="grid gap-6 lg:grid-cols-[1fr_18rem]">
            <Pitch
              leagueSlug={leagueSlug}
              players={squadPlayers}
              starters={starters}
              captainId={captainId}
              selectedId={selectedId}
              onSelect={handlePitchClick}
            />
            <aside className="flex flex-col gap-4">
              <div className="rounded-xl border bg-card p-4">
                <h2 className="font-semibold">Ako upraviť zostavu</h2>
                <ol className="mt-2 list-decimal space-y-1 pl-4 text-sm text-muted-foreground">
                  <li>Klikni na hráča v zostave.</li>
                  <li>Klikni na náhradníka, s ktorým ho chceš vymeniť.</li>
                  <li>Kapitánovi sa body počítajú dvojnásobne.</li>
                </ol>
              </div>
              {selected && (
                <div className="rounded-xl border bg-card p-4">
                  <p className="text-xs text-muted-foreground">Vybraný hráč</p>
                  <PlayerLink leagueSlug={leagueSlug} id={selected.id} name={selected.name} className="font-semibold">
                    {selected.name}
                  </PlayerLink>
                  <p className="text-sm text-muted-foreground">
                    {selected.clubName} · {selected.totalPoints} b.
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button
                      size="sm"
                      disabled={!starters.includes(selected.id) || captainId === selected.id}
                      onClick={() => {
                        setCaptainId(selected.id)
                        setSelectedId(null)
                      }}
                    >
                      Spraviť kapitánom
                    </Button>
                    <Button size="sm" variant="ghost" onClick={() => setSelectedId(null)}>
                      Zrušiť
                    </Button>
                  </div>
                  {!starters.includes(selected.id) && (
                    <p className="mt-2 text-xs text-muted-foreground">
                      Teraz klikni na hráča v zostave, ktorého nahradí.
                    </p>
                  )}
                </div>
              )}
            </aside>
          </div>
        </TabsContent>

        <TabsContent value="transfers" className="mt-4">
          <div className="grid gap-6 lg:grid-cols-[22rem_1fr]">
            <SquadList leagueSlug={leagueSlug} players={squadPlayers} onRemove={removePlayer} disabled={locked} />
            <PlayerMarket leagueSlug={leagueSlug} players={players} canAdd={canAdd} onAdd={addPlayer} disabled={locked} />
          </div>
        </TabsContent>
      </Tabs>
    </div>
  )
}

function Stat({ label, value, className }: { label: string; value: string; className?: string }) {
  return (
    <div>
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className={cn('font-mono text-sm font-semibold', className)}>{value}</p>
    </div>
  )
}
