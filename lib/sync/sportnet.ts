/* eslint-disable @typescript-eslint/no-explicit-any */
// Minimal client for the public sportnet API (the data source behind futbalnet.sk).

const UA = { 'user-agent': 'Mozilla/5.0' }

export type SportnetTeam = {
  _id: string
  name?: string
  displayName?: string
  organization?: { _id: string }
  additionalProperties?: { homeaway?: 'home' | 'away' }
}

export type SportnetMatch = {
  _id: string
  round?: { name?: string }
  startDate?: string
  closed?: boolean
  detailUrl?: string
  score?: number[]
  contumationScore?: number[]
  __issfMatchStatus?: string
  competitionPart?: { _id?: string }
  sportGround?: { sportObjectName?: string }
  teams?: SportnetTeam[]
}

export type MatchPlayerRow = {
  sportnetId: string
  name: string
  teamId: string
  position: 'GK' | 'DEF' | 'MID' | 'FWD' | null
  minutes: number
  goals: number
  yellow: number
  secondYellow: number
  red: number
  cleanSheet: boolean
}

export type MatchEventRow = {
  seq: number
  minute: number
  eventType: string
  detail: string | null
  teamId: string | null
  playerId: string | null
  playerName: string | null
  relatedName: string | null
  reason: string | null
}

export type MatchDetail = { players: MatchPlayerRow[]; events: MatchEventRow[] }

async function getText(url: string, attempts = 3): Promise<string | null> {
  for (let attempt = 0; attempt < attempts; attempt++) {
    try {
      const res = await fetch(url, { headers: UA, cache: 'no-store', signal: AbortSignal.timeout(15_000) })
      if (res.ok) return await res.text()
      if (res.status === 404) return null
    } catch {
      // retry below
    }
    await new Promise((r) => setTimeout(r, 400 * (attempt + 1)))
  }
  return null
}

export const matchSides = (match: SportnetMatch) => ({
  home: match.teams?.find((t) => t.additionalProperties?.homeaway === 'home'),
  away: match.teams?.find((t) => t.additionalProperties?.homeaway === 'away'),
})

const competitionCache = new Map<string, Promise<SportnetMatch[]>>()

/** All matches of a competition. Several leagues share one competition, so a run caches the listing. */
export function listCompetitionMatches(appSpace: string, competitionId: string): Promise<SportnetMatch[]> {
  const cacheKey = `${appSpace}/${competitionId}`
  const cached = competitionCache.get(cacheKey)
  if (cached) return cached
  const promise = (async () => {
    const all: SportnetMatch[] = []
    let offset: number | null = 0
    while (offset !== null) {
      const url = `https://sutaze.api.sportnet.online/api/v2/public/${appSpace}/competitions/${competitionId}/matches?limit=100&offset=${offset}`
      const text = await getText(url)
      if (!text) throw new Error(`Cannot list matches for ${cacheKey}`)
      const json = JSON.parse(text) as { matches: SportnetMatch[]; nextOffset?: number | null }
      all.push(...json.matches)
      offset = json.nextOffset ?? null
    }
    return [...new Map(all.map((m) => [m._id, m])).values()]
  })()
  competitionCache.set(cacheKey, promise)
  promise.catch(() => competitionCache.delete(cacheKey))
  return promise
}

export function clearCompetitionCache() {
  competitionCache.clear()
}

function extractArray(text: string, key: string): any[] | null {
  const start = text.indexOf(`"${key}":[`)
  if (start === -1) return null
  let i = text.indexOf('[', start)
  const begin = i
  let depth = 0
  let inString = false
  for (; i < text.length; i++) {
    const ch = text[i]
    if (inString) {
      if (ch === '\\') i++
      else if (ch === '"') inString = false
    } else if (ch === '"') inString = true
    else if (ch === '[') depth++
    else if (ch === ']') {
      depth--
      if (depth === 0) {
        try {
          return JSON.parse(text.slice(begin, i + 1))
        } catch {
          return null
        }
      }
    }
  }
  return null
}

const unescapeHtml = (html: string) => html.replace(/\\"/g, '"').replace(/\\\\/g, '\\')

const minuteOf = (event: any) => Number.parseInt(String(event.eventTime ?? '0').split(':')[0], 10) || 0

function positionFromNomination(raw: unknown): MatchPlayerRow['position'] {
  const v = String(raw ?? '').toLowerCase()
  if (/brank|goal|^gk|^b$/.test(v)) return 'GK'
  if (/obran|defen|^d$/.test(v)) return 'DEF'
  if (/z[aá]lo|midf|^m$/.test(v)) return 'MID'
  if (/[uú]to|forw|^f$|^a$/.test(v)) return 'FWD'
  return null
}

/** Scrapes lineups, minutes and events of one played match. Returns null when the page is unavailable. */
export async function scrapeMatch(match: SportnetMatch): Promise<MatchDetail | null> {
  if (!match.detailUrl) return null
  const html = await getText(match.detailUrl)
  if (!html) return null
  const text = unescapeHtml(html)
  const events = extractArray(text, 'events')
  const nominations = extractArray(text, 'nominations')
  if (!events || !nominations) return null

  const { home } = matchSides(match)
  const forfeited = match.__issfMatchStatus === 'KONTUMOVANY' && Array.isArray(match.contumationScore)
  const [homeScore, awayScore] = (forfeited ? match.contumationScore : match.score) ?? []

  const matchLength = Math.max(90, events.reduce((max, e) => Math.max(max, minuteOf(e)), 0))

  type Acc = {
    sportnetId: string
    name: string
    teamId: string
    position: MatchPlayerRow['position']
    start: number | null
    end: number | null
    goals: number
    yellow: number
    red: number
    secondYellow: number
  }
  const players = new Map<string, Acc>()
  for (const nom of nominations) {
    for (const a of nom.athletes ?? []) {
      const id = a.sportnetUser._id as string
      players.set(id, {
        sportnetId: id,
        name: a.sportnetUser.name,
        teamId: nom.teamId,
        position: positionFromNomination(a.additionalData?.position),
        start: a.additionalData?.substitute ? null : 0,
        end: a.additionalData?.substitute ? null : matchLength,
        goals: 0,
        yellow: 0,
        red: 0,
        secondYellow: 0,
      })
    }
  }

  const get = (id: string, teamId: string, name = ''): Acc => {
    let p = players.get(id)
    if (!p) {
      p = { sportnetId: id, name, teamId, position: null, start: null, end: null, goals: 0, yellow: 0, red: 0, secondYellow: 0 }
      players.set(id, p)
    }
    return p
  }

  for (const e of events) {
    const minute = minuteOf(e)
    if (!e.player) continue
    const p = get(e.player._id, e.team, e.player.name)
    switch (e.eventType) {
      case 'goal':
        if (!/own|vlastn/i.test(`${e.type ?? ''}`)) p.goals++
        break
      case 'yellow_card':
        p.yellow++
        break
      case 'second_yellow_card':
        p.secondYellow++
        p.red++
        p.end = Math.min(p.end ?? matchLength, minute)
        break
      case 'red_card':
        p.red++
        p.end = Math.min(p.end ?? matchLength, minute)
        break
      case 'substitution': {
        p.end = minute
        if (e.replacement) {
          const r = get(e.replacement._id, e.team, e.replacement.name)
          r.start = minute
          r.end = r.end ?? matchLength
        }
        break
      }
    }
  }

  const rows: MatchPlayerRow[] = []
  for (const p of players.values()) {
    if (p.start === null) continue
    const end = p.end ?? matchLength
    const conceded = p.teamId === home?._id ? awayScore : homeScore
    rows.push({
      sportnetId: p.sportnetId,
      name: p.name,
      teamId: p.teamId,
      position: p.position,
      minutes: Math.max(0, Math.min(matchLength, end) - p.start),
      goals: p.goals,
      yellow: p.yellow,
      secondYellow: p.secondYellow,
      red: p.red,
      cleanSheet: conceded === 0,
    })
  }

  return {
    players: rows,
    events: events.map((e, seq) => ({
      seq,
      minute: minuteOf(e),
      eventType: e.eventType,
      detail: e.type ?? null,
      teamId: e.team ?? null,
      playerId: e.player?._id ?? null,
      playerName: e.player?.name ?? null,
      relatedName: e.replacement?.name ?? null,
      reason: e.reason ?? null,
    })),
  }
}
