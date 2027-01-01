// Usage: node scripts/scrape-leagues.mjs [league-slug ...]
// Scrapes fixtures, club rosters and played-match details for every league
// into scripts/data/<slug>.json.
import fs from 'node:fs'
import path from 'node:path'
import { LEAGUES } from './leagues.mjs'

const OUT = path.join(process.cwd(), 'scripts', 'data')
const UA = { 'user-agent': 'Mozilla/5.0' }

async function getText(url) {
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const res = await fetch(url, { headers: UA })
      if (res.ok) return await res.text()
      if (res.status === 404) return null
    } catch {}
    await new Promise((r) => setTimeout(r, 600 * (attempt + 1)))
  }
  return null
}

async function runPool(items, size, worker) {
  const results = new Array(items.length)
  let next = 0
  await Promise.all(
    Array.from({ length: size }, async () => {
      while (next < items.length) {
        const i = next++
        results[i] = await worker(items[i], i)
      }
    }),
  )
  return results
}

const competitionCache = new Map()
async function listCompetitionMatches(appSpace, competitionId) {
  const cacheKey = `${appSpace}/${competitionId}`
  if (competitionCache.has(cacheKey)) return competitionCache.get(cacheKey)
  const all = []
  let offset = 0
  while (offset !== null) {
    const url = `https://sutaze.api.sportnet.online/api/v2/public/${appSpace}/competitions/${competitionId}/matches?limit=100&offset=${offset}`
    const text = await getText(url)
    if (!text) throw new Error(`Cannot list matches for ${competitionId}`)
    const json = JSON.parse(text)
    all.push(...json.matches)
    offset = json.nextOffset ?? null
  }
  const unique = [...new Map(all.map((m) => [m._id, m])).values()]
  competitionCache.set(cacheKey, unique)
  return unique
}

function extractArray(text, key) {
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

const unescape = (html) => html.replace(/\\"/g, '"').replace(/\\\\/g, '\\')

function minuteOf(event) {
  const [m] = String(event.eventTime ?? '0').split(':')
  return Number.parseInt(m, 10) || 0
}

const sides = (match) => ({
  home: match.teams?.find((t) => t.additionalProperties?.homeaway === 'home'),
  away: match.teams?.find((t) => t.additionalProperties?.homeaway === 'away'),
})

function positionFromKey(key = '') {
  if (/goalkeeper/.test(key)) return 'GK'
  if (/defen|back/.test(key)) return 'DEF'
  if (/midfield/.test(key)) return 'MID'
  if (/forward|striker|attack/.test(key)) return 'FWD'
  return null
}

function positionFromNomination(raw) {
  const v = String(raw ?? '').toLowerCase()
  if (/brank|goal|^gk|^b$/.test(v)) return 'GK'
  if (/obran|defen|^d$/.test(v)) return 'DEF'
  if (/z[aá]lo|midf|^m$/.test(v)) return 'MID'
  if (/[uú]to|forw|^f$|^a$/.test(v)) return 'FWD'
  return null
}

async function scrapeRoster(club) {
  const base = `https://sportnet.sme.sk/futbalnet/k/${club.orgSlug}/`
  const orgHtml = await getText(base)
  if (!orgHtml) return []
  const candidates = [...new Set([...orgHtml.matchAll(/\/tim\/(dospeli[a-z0-9-]*)\/hraci\//g)].map((m) => m[1]))]
  if (candidates.length === 0) return []
  const letter = club.teamDisplay?.match(/\(([A-Za-z])\)/)?.[1]?.toLowerCase() ?? 'a'
  const teamSlug =
    candidates.find((c) => c === `dospeli-m-${letter}`) ??
    candidates.find((c) => c === 'dospeli-m-a') ??
    candidates[0]
  const html = await getText(`${base}tim/${teamSlug}/hraci/`)
  if (!html) return []
  const groups = extractArray(unescape(html), 'athleteGroups') ?? []
  const roster = []
  for (const group of groups) {
    const position = positionFromKey(group.key)
    for (const a of group.athletes ?? []) {
      const sportnetId = a.meta?.sportnetId
      if (!sportnetId) continue
      roster.push({
        sportnetId,
        name: a.name,
        slug: a.playerUrl?.split('/').filter(Boolean).pop() ?? null,
        position: position ?? 'MID',
        groupKey: group.key,
      })
    }
  }
  return roster
}

async function scrapeMatch(match) {
  const html = await getText(match.detailUrl)
  if (!html) throw new Error(`No page ${match.detailUrl}`)
  const text = unescape(html)
  const events = extractArray(text, 'events')
  const nominations = extractArray(text, 'nominations')
  if (!events || !nominations) throw new Error(`No events/nominations ${match.detailUrl}`)

  const { home, away } = sides(match)
  const forfeited = match.__issfMatchStatus === 'KONTUMOVANY' && Array.isArray(match.contumationScore)
  const [homeScore, awayScore] = forfeited ? match.contumationScore : match.score

  const lastEvent = events.reduce((max, e) => Math.max(max, minuteOf(e)), 0)
  const matchLength = Math.max(90, lastEvent)

  const players = new Map()
  for (const nom of nominations) {
    for (const a of nom.athletes ?? []) {
      const id = a.sportnetUser._id
      players.set(id, {
        sportnetId: id,
        name: a.sportnetUser.name,
        orgId: nom.teamId,
        nomPosition: positionFromNomination(a.additionalData?.position),
        start: a.additionalData?.substitute ? null : 0,
        end: a.additionalData?.substitute ? null : matchLength,
        goals: 0,
        ownGoals: 0,
        yellow: 0,
        red: 0,
        secondYellow: 0,
      })
    }
  }

  const get = (id, teamId, name = '') => {
    if (!players.has(id)) {
      players.set(id, {
        sportnetId: id,
        name,
        orgId: teamId,
        nomPosition: null,
        start: null,
        end: null,
        goals: 0,
        ownGoals: 0,
        yellow: 0,
        red: 0,
        secondYellow: 0,
      })
    }
    return players.get(id)
  }

  for (const e of events) {
    const minute = minuteOf(e)
    if (!e.player) continue
    const p = get(e.player._id, e.team, e.player.name)
    switch (e.eventType) {
      case 'goal':
        if (/own|vlastn/i.test(`${e.type ?? ''}`)) p.ownGoals++
        else p.goals++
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

  const rows = []
  for (const p of players.values()) {
    if (p.start === null) continue
    const end = p.end ?? matchLength
    const conceded = p.orgId === home._id ? awayScore : homeScore
    rows.push({
      sportnetId: p.sportnetId,
      name: p.name,
      orgId: p.orgId,
      nomPosition: p.nomPosition,
      minutes: Math.max(0, Math.min(matchLength, end) - p.start),
      goals: p.goals,
      ownGoals: p.ownGoals,
      yellow: p.yellow,
      secondYellow: p.secondYellow,
      red: p.red,
      cleanSheet: conceded === 0,
    })
  }

  return {
    sportnetId: match._id,
    players: rows,
    events: events.map((e, seq) => ({
      seq,
      minute: minuteOf(e),
      eventType: e.eventType,
      detail: e.type ?? null,
      orgId: e.team ?? null,
      playerId: e.player?._id ?? null,
      playerName: e.player?.name ?? null,
      relatedName: e.replacement?.name ?? null,
      reason: e.reason ?? null,
    })),
  }
}

async function scrapeLeague(league) {
  const all = await listCompetitionMatches(league.appSpace, league.competitionId)
  const raw = all.filter((m) => m.competitionPart?._id === league.partId && sides(m).home && sides(m).away)
  console.log(`[${league.slug}] matches: ${raw.length}`)

  const clubsByOrg = new Map()
  for (const m of raw) {
    for (const t of m.teams) {
      const orgId = t.organization?._id
      if (!orgId || clubsByOrg.has(orgId)) continue
      clubsByOrg.set(orgId, {
        orgId,
        orgSlug: orgId.replace(/\.futbalnet\.sk$/, ''),
        name: t.name,
        teamDisplay: t.displayName ?? null,
        logo: t.organization?.logo_public_url ?? null,
      })
    }
  }
  const clubs = [...clubsByOrg.values()]
  console.log(`[${league.slug}] clubs: ${clubs.length}`)

  const fixtures = raw
    .map((m) => {
      const { home, away } = sides(m)
      const forfeited = m.__issfMatchStatus === 'KONTUMOVANY' && Array.isArray(m.contumationScore)
      const played = m.closed === true
      const [homeScore, awayScore] = forfeited ? m.contumationScore : m.score ?? []
      return {
        sportnetId: m._id,
        round: Number(m.round?.name) || 0,
        kickoff: m.startDate,
        homeOrgId: home.organization._id,
        awayOrgId: away.organization._id,
        homeScore: played && Number.isInteger(homeScore) ? homeScore : null,
        awayScore: played && Number.isInteger(awayScore) ? awayScore : null,
        status: m.__issfMatchStatus ?? null,
        venue: m.sportGround?.sportObjectName ?? null,
      }
    })
    .filter((f) => f.round > 0 && f.kickoff)
    .sort((a, b) => a.round - b.round || a.kickoff.localeCompare(b.kickoff))

  const roster = {}
  await runPool(clubs, 6, async (club) => {
    roster[club.orgId] = await scrapeRoster(club)
  })
  const groupKeys = new Set(Object.values(roster).flat().map((p) => p.groupKey))
  console.log(`[${league.slug}] roster groups: ${[...groupKeys].join(', ')}`)
  console.log(
    `[${league.slug}] players: ${Object.values(roster).reduce((s, r) => s + r.length, 0)}; clubs without roster: ${clubs.filter((c) => !roster[c.orgId]?.length).map((c) => c.name).join(', ') || 'none'}`,
  )

  const played = raw.filter((m) => m.closed === true && ['ODOHRATY', 'KONTUMOVANY'].includes(m.__issfMatchStatus) && m.detailUrl)
  let done = 0
  const details = await runPool(played, 6, async (m) => {
    try {
      const d = await scrapeMatch(m)
      if (++done % 25 === 0) console.log(`[${league.slug}] scraped ${done}/${played.length}`)
      return d
    } catch (err) {
      return null
    }
  })
  const matches = details.filter(Boolean)
  console.log(`[${league.slug}] match details: ${matches.length}/${played.length}`)

  const data = { league, scrapedAt: new Date().toISOString(), clubs, fixtures, roster, matches }
  fs.mkdirSync(OUT, { recursive: true })
  fs.writeFileSync(path.join(OUT, `${league.slug}.json`), JSON.stringify(data))
}

const wanted = process.argv.slice(2)
const selected = wanted.length ? LEAGUES.filter((l) => wanted.includes(l.slug)) : LEAGUES
for (const league of selected) {
  await scrapeLeague(league)
}
