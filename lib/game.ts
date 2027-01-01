export type Position = 'GK' | 'DEF' | 'MID' | 'FWD'

export const POSITIONS: Position[] = ['GK', 'DEF', 'MID', 'FWD']

export const POSITION_LABEL: Record<Position, string> = {
  GK: 'Brankár',
  DEF: 'Obranca',
  MID: 'Záložník',
  FWD: 'Útočník',
}

export const POSITION_SHORT: Record<Position, string> = {
  GK: 'BRA',
  DEF: 'OBR',
  MID: 'ZAL',
  FWD: 'ÚTO',
}

export const POSITION_LABEL_PLURAL: Record<Position, string> = {
  GK: 'Brankári',
  DEF: 'Obrancovia',
  MID: 'Záložníci',
  FWD: 'Útočníci',
}

export const SQUAD_SIZE = 15
export const STARTERS = 11
export const BUDGET = 1000
export const MAX_PER_CLUB = 3

export const SQUAD_LIMITS: Record<Position, number> = {
  GK: 2,
  DEF: 5,
  MID: 5,
  FWD: 3,
}

export const STARTER_MIN: Record<Position, number> = {
  GK: 1,
  DEF: 3,
  MID: 2,
  FWD: 1,
}

export const STARTER_MAX: Record<Position, number> = {
  GK: 1,
  DEF: 5,
  MID: 5,
  FWD: 3,
}

export type MarketPlayer = {
  id: number
  name: string
  position: Position
  price: number
  clubId: number
  clubName: string
  clubShort: string
  clubColor: string
  clubLogo: string | null
  totalPoints: number
  lastPoints: number
  goals: number
  assists: number
}

export type SquadSelection = {
  squad: number[]
  starters: number[]
  captainId: number | null
}

export function formatPrice(price: number) {
  return `${(price / 10).toFixed(1).replace('.', ',')} M€`
}

export function countBy<T>(items: T[], key: (item: T) => string | number) {
  const counts = new Map<string | number, number>()
  for (const item of items) {
    const k = key(item)
    counts.set(k, (counts.get(k) ?? 0) + 1)
  }
  return counts
}

export function validateSelection(
  selection: SquadSelection,
  playersById: Map<number, Pick<MarketPlayer, 'id' | 'position' | 'price' | 'clubId'>>,
): string | null {
  const { squad, starters, captainId } = selection
  if (new Set(squad).size !== squad.length) return 'Hráč je v kádri viackrát.'
  if (squad.length !== SQUAD_SIZE)
    return `Káder musí mať presne ${SQUAD_SIZE} hráčov.`

  const squadPlayers = squad.map((id) => playersById.get(id))
  if (squadPlayers.some((p) => !p)) return 'Neplatný hráč v kádri.'
  const valid = squadPlayers as NonNullable<(typeof squadPlayers)[number]>[]

  const byPos = countBy(valid, (p) => p.position)
  for (const pos of POSITIONS) {
    if ((byPos.get(pos) ?? 0) !== SQUAD_LIMITS[pos])
      return `Potrebuješ ${SQUAD_LIMITS[pos]}× ${POSITION_LABEL[pos].toLowerCase()}.`
  }

  const byClub = countBy(valid, (p) => p.clubId)
  for (const count of byClub.values()) {
    if (count > MAX_PER_CLUB)
      return `Maximálne ${MAX_PER_CLUB} hráči z jedného klubu.`
  }

  const cost = valid.reduce((sum, p) => sum + p.price, 0)
  if (cost > BUDGET) return 'Prekročil si rozpočet.'

  if (new Set(starters).size !== starters.length || starters.length !== STARTERS)
    return `Základná zostava musí mať ${STARTERS} hráčov.`
  if (starters.some((id) => !squad.includes(id)))
    return 'Hráč v zostave nie je v kádri.'

  const starterPos = countBy(
    starters.map((id) => playersById.get(id)!),
    (p) => p.position,
  )
  for (const pos of POSITIONS) {
    const c = starterPos.get(pos) ?? 0
    if (c < STARTER_MIN[pos] || c > STARTER_MAX[pos])
      return `Neplatná formácia: ${POSITION_LABEL_PLURAL[pos].toLowerCase()} ${STARTER_MIN[pos]}–${STARTER_MAX[pos]}.`
  }

  if (captainId === null || !starters.includes(captainId))
    return 'Vyber kapitána zo základnej zostavy.'

  return null
}

export const SCORING_RULES = [
  { label: 'Odohrané minúty (1–59)', points: '+1' },
  { label: 'Odohraných 60+ minút', points: '+2' },
  { label: 'Gól brankára / obrancu', points: '+6' },
  { label: 'Gól záložníka', points: '+5' },
  { label: 'Gól útočníka', points: '+4' },
  { label: 'Asistencia', points: '+3' },
  { label: 'Čisté konto (BRA/OBR)', points: '+4' },
  { label: 'Čisté konto (ZÁL)', points: '+1' },
  { label: 'Žltá karta', points: '−1' },
  { label: 'Červená karta', points: '−3' },
  { label: 'Kapitán', points: '×2' },
]

export function calculatePoints(
  position: Position,
  s: {
    minutes: number
    goals: number
    assists: number
    cleanSheet: boolean
    yellow: number
    red: number
  },
) {
  let pts = s.minutes >= 60 ? 2 : s.minutes > 0 ? 1 : 0
  pts += s.goals * (position === 'FWD' ? 4 : position === 'MID' ? 5 : 6)
  pts += s.assists * 3
  if (s.cleanSheet && s.minutes >= 60) {
    if (position === 'GK' || position === 'DEF') pts += 4
    else if (position === 'MID') pts += 1
  }
  pts -= s.yellow
  pts -= s.red * 3
  return pts
}
