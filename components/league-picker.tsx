'use client'

import { Clock, Users } from 'lucide-react'
import Link from 'next/link'
import { createContext, use, useId, useMemo, useState, type ReactNode } from 'react'
import { Button } from '@/components/ui/button'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'

export type PickerLeague = {
  id: number
  slug: string
  name: string
  tier: number
  groupName: string
  federation: string
  clubCount: number
  managerCount: number
  playedRounds: number
  totalRounds: number
  deadlineLabel: string | null
  hasTeam: boolean
}

const FEDERATIONS = [
  { id: 'VsFZ', label: 'Východ', title: 'Východoslovenský zväz' },
  { id: 'SsFZ', label: 'Stred', title: 'Stredoslovenský zväz' },
  { id: 'ZsFZ', label: 'Západ', title: 'Západoslovenský zväz' },
  { id: 'BFZ', label: 'Bratislava', title: 'Bratislavský zväz' },
]

const DISTRICT_PATTERN = /FZ|zväz/
const WHOLE_FEDERATION = '__whole__'

function groupOf(league: PickerLeague) {
  return league.groupName.split(' · ').slice(1).join(' · ')
}

function groupValue(league: PickerLeague) {
  return groupOf(league) || WHOLE_FEDERATION
}

function groupLabel(value: string) {
  return value === WHOLE_FEDERATION ? 'Celý zväz' : value
}

type Selection = { federation: string; tier: number; group: string; slug: string }

export function LeaguePicker({
  leagues,
  signedIn,
  initialFederation,
  initialLeague,
}: {
  leagues: PickerLeague[]
  signedIn: boolean
  initialFederation?: string
  initialLeague?: string
}) {
  const federations = FEDERATIONS.filter((f) => leagues.some((l) => l.federation === f.id))

  const byFederation = useMemo(() => {
    const map = new Map<string, PickerLeague[]>()
    for (const f of FEDERATIONS) {
      map.set(
        f.id,
        leagues
          .filter((l) => l.federation === f.id)
          .sort(
            (a, b) =>
              a.tier - b.tier ||
              groupLabel(groupValue(a)).localeCompare(groupLabel(groupValue(b)), 'sk', {
                numeric: true,
              }) ||
              a.name.localeCompare(b.name, 'sk', { numeric: true }),
          ),
      )
    }
    return map
  }, [leagues])

  function resolve(
    federation: string,
    want: { tier?: number; group?: string; slug?: string } = {},
  ): Selection {
    const pool = byFederation.get(federation) ?? []
    const preferred = (list: PickerLeague[]) => list.find((l) => l.hasTeam) ?? list[0]

    const tier = pool.some((l) => l.tier === want.tier) ? (want.tier as number) : preferred(pool)?.tier
    const tierPool = pool.filter((l) => l.tier === tier)

    const group = tierPool.some((l) => groupValue(l) === want.group)
      ? (want.group as string)
      : preferred(tierPool) && groupValue(preferred(tierPool))
    const groupPool = tierPool.filter((l) => groupValue(l) === group)

    const slug = groupPool.some((l) => l.slug === want.slug)
      ? (want.slug as string)
      : (preferred(groupPool)?.slug ?? '')

    return { federation, tier: tier ?? 0, group: group ?? '', slug }
  }

  const [selection, setSelection] = useState<Selection>(() => {
    const requested = leagues.find((l) => l.slug === initialLeague)
    if (requested) {
      return resolve(requested.federation, {
        tier: requested.tier,
        group: groupValue(requested),
        slug: requested.slug,
      })
    }
    if (federations.some((f) => f.id === initialFederation)) {
      return resolve(initialFederation as string)
    }
    const mine = leagues.find((l) => l.hasTeam)
    if (mine) {
      return resolve(mine.federation, {
        tier: mine.tier,
        group: groupValue(mine),
        slug: mine.slug,
      })
    }
    return resolve(federations[0]?.id ?? '')
  })

  const federationLeagues = byFederation.get(selection.federation) ?? []
  const tiers = [...new Set(federationLeagues.map((l) => l.tier))]
  const tierLeagues = federationLeagues.filter((l) => l.tier === selection.tier)
  const groups = [...new Set(tierLeagues.map(groupValue))]
  const groupLeagues = tierLeagues.filter((l) => groupValue(l) === selection.group)
  const selected = groupLeagues.find((l) => l.slug === selection.slug) ?? groupLeagues[0]

  const hasDistricts = groups.some((g) => DISTRICT_PATTERN.test(g))
  const groupHeading = hasDistricts ? 'Oblastný zväz' : 'Skupina'
  const showGroup = groups.length > 1
  const showCompetition = groupLeagues.length > 1

  function update(next: Selection) {
    setSelection(next)
    const params = new URLSearchParams({ zvaz: next.federation, liga: next.slug })
    window.history.replaceState(null, '', `?${params.toString()}`)
  }

  function onFederationChange(value: string | null) {
    if (value) update(resolve(value, { tier: selection.tier }))
  }

  function onTierChange(value: string | null) {
    if (value) update(resolve(selection.federation, { tier: Number(value) }))
  }

  function onGroupChange(value: string | null) {
    if (value) update(resolve(selection.federation, { tier: selection.tier, group: value }))
  }

  function onCompetitionChange(value: string | null) {
    if (value) {
      update(
        resolve(selection.federation, {
          tier: selection.tier,
          group: selection.group,
          slug: value,
        }),
      )
    }
  }

  if (federations.length === 0) {
    return <p className="text-center text-muted-foreground">Súťaže sa pripravujú.</p>
  }

  let step = 0
  const nextStep = () => ++step

  return (
    <div className="mx-auto max-w-3xl">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field step={nextStep()} label="Zväz">
          <Select value={selection.federation} onValueChange={onFederationChange}>
            <PickerTrigger>
              <SelectValue>
                {(v: string) => FEDERATIONS.find((f) => f.id === v)?.title ?? v}
              </SelectValue>
            </PickerTrigger>
            <SelectContent alignItemWithTrigger={false}>
              {federations.map((f) => (
                <SelectItem key={f.id} value={f.id}>
                  {f.label}
                  <span className="text-muted-foreground">
                    {byFederation.get(f.id)?.length} líg
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>

        <Field step={nextStep()} label="Liga">
          <Select value={String(selection.tier)} onValueChange={onTierChange}>
            <PickerTrigger>
              <SelectValue>{(v: string) => `${v}. liga`}</SelectValue>
            </PickerTrigger>
            <SelectContent alignItemWithTrigger={false}>
              {tiers.map((tier) => (
                <SelectItem key={tier} value={String(tier)}>
                  {tier}. liga
                  <span className="text-muted-foreground">
                    {federationLeagues.filter((l) => l.tier === tier).length} súťaží
                  </span>
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </Field>

        {showGroup && (
          <Field step={nextStep()} label={groupHeading}>
            <Select value={selection.group} onValueChange={onGroupChange}>
              <PickerTrigger>
                <SelectValue>{(v: string) => groupLabel(v)}</SelectValue>
              </PickerTrigger>
              <SelectContent alignItemWithTrigger={false} className="max-h-96 min-w-72">
                {groups.map((g) => (
                  <SelectItem key={g} value={g}>
                    {groupLabel(g)}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        )}

        {showCompetition && (
          <Field step={nextStep()} label="Súťaž">
            <Select value={selected?.slug ?? ''} onValueChange={onCompetitionChange}>
              <PickerTrigger>
                <SelectValue>
                  {(v: string) => groupLeagues.find((l) => l.slug === v)?.name ?? v}
                </SelectValue>
              </PickerTrigger>
              <SelectContent alignItemWithTrigger={false} className="max-h-96 min-w-72">
                {groupLeagues.map((l) => (
                  <SelectItem key={l.slug} value={l.slug}>
                    {l.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        )}
      </div>

      {selected && <LeagueCard league={selected} signedIn={signedIn} />}
    </div>
  )
}

const LabelContext = createContext<string | undefined>(undefined)

function Field({ step, label, children }: { step: number; label: string; children: ReactNode }) {
  const id = useId()
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <label
        id={id}
        className="font-mono text-xs uppercase tracking-widest text-muted-foreground"
      >
        {step}. {label}
      </label>
      <LabelContext value={id}>{children}</LabelContext>
    </div>
  )
}

function PickerTrigger({ children }: { children: ReactNode }) {
  const labelId = use(LabelContext)
  return (
    <SelectTrigger aria-labelledby={labelId} className="h-10 w-full text-base">
      {children}
    </SelectTrigger>
  )
}

function LeagueCard({ league, signedIn }: { league: PickerLeague; signedIn: boolean }) {
  const base = `/liga/${league.slug}`
  const group = groupOf(league)
  return (
    <div className="mt-6 flex flex-col rounded-xl border bg-card p-6">
      <div className="flex items-start justify-between gap-2">
        <div>
          <p className="font-mono text-xs uppercase tracking-widest text-muted-foreground">
            {league.tier}. liga
          </p>
          <h2 className="mt-1 text-2xl font-semibold tracking-tight">{league.name}</h2>
          <p className="text-sm text-muted-foreground">
            {group ? `${group} · ` : ''}
            {FEDERATIONS.find((f) => f.id === league.federation)?.title}
          </p>
        </div>
        {league.hasTeam && (
          <span className="rounded-full bg-accent px-2 py-0.5 text-xs font-medium text-accent-foreground">
            Máš tím
          </span>
        )}
      </div>
      <dl className="mt-6 grid grid-cols-3 gap-2 text-center">
        <div>
          <dt className="text-xs text-muted-foreground">Kluby</dt>
          <dd className="font-mono text-xl font-semibold">{league.clubCount}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Odohrané kolá</dt>
          <dd className="font-mono text-xl font-semibold">
            {league.playedRounds}/{league.totalRounds}
          </dd>
        </div>
        <div>
          <dt className="flex items-center justify-center gap-1 text-xs text-muted-foreground">
            <Users className="size-3" aria-hidden />
            Manažéri
          </dt>
          <dd className="font-mono text-xl font-semibold">{league.managerCount}</dd>
        </div>
      </dl>
      <p className="mt-6 flex items-center gap-1.5 text-xs text-muted-foreground">
        <Clock className="size-3.5" aria-hidden />
        {league.deadlineLabel ? `Uzávierka: ${league.deadlineLabel}` : 'Sezóna skončila'}
      </p>
      <div className="mt-5 flex gap-2">
        <Button
          nativeButton={false}
          render={<Link href={signedIn ? `${base}/tim` : '/sign-up'} />}
          size="lg"
          className="flex-1"
        >
          {league.hasTeam ? 'Môj tím' : 'Vytvoriť tím'}
        </Button>
        <Button nativeButton={false} render={<Link href={base} />} size="lg" variant="outline">
          Prehľad
        </Button>
      </div>
    </div>
  )
}
