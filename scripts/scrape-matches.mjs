import fs from 'node:fs'
import path from 'node:path'

const OUT = path.join(process.cwd(), 'scripts', 'data')
const SEASON = '2026/2027'
const COMPETITION_ID = '6a193c2644ff24612e37f321'
const UA = { 'user-agent': 'Mozilla/5.0' }

async function getText(url) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const res = await fetch(url, { headers: UA })
    if (res.ok) return res.text()
    await new Promise((r) => setTimeout(r, 500 * (attempt + 1)))
  }
  throw new Error(`Failed to fetch ${url}`)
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

async function listMatches() {
  const all = []
  let offset = 0
  while (offset !== null) {
    const url = `https://sutaze.api.sportnet.online/api/v2/public/SsFZ/competitions/${COMPETITION_ID}/matches?limit=100&offset=${offset}`
    const json = JSON.parse(await getText(url))
    all.push(...json.matches)
    offset = json.nextOffset ?? null
  }
  const unique = new Map(all.map((m) => [m._id, m]))
  return [...unique.values()].filter(
    (m) =>
      m.competitionPart?.name.includes('Sever') &&
      m.season?.name === SEASON &&
      m.closed === true &&
      m.__issfMatchStatus === 'ODOHRATY',
  )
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
      if (depth === 0) return JSON.parse(text.slice(begin, i + 1))
    }
  }
  return null
}

function minuteOf(event) {
  const [m] = String(event.eventTime ?? '0').split(':')
  return Number.parseInt(m, 10) || 0
}

async function scrapeMatch(match) {
  const html = await getText(match.detailUrl)
  const text = html.replace(/\\"/g, '"').replace(/\\\\/g, '\\')
  const events = extractArray(text, 'events')
  const nominations = extractArray(text, 'nominations')
  if (!events || !nominations) throw new Error(`No events/nominations for ${match.detailUrl}`)

  const home = match.teams.find((t) => t.additionalProperties?.homeaway === 'home')
  const away = match.teams.find((t) => t.additionalProperties?.homeaway === 'away')
  const [homeScore, awayScore] = match.score

  const lastEvent = events.reduce((max, e) => Math.max(max, minuteOf(e)), 0)
  const matchLength = Math.max(90, lastEvent)

  const players = new Map()
  const teamOf = new Map()
  for (const nom of nominations) {
    for (const a of nom.athletes ?? []) {
      const id = a.sportnetUser._id
      teamOf.set(id, nom.teamId)
      players.set(id, {
        sportnetId: id,
        name: a.sportnetUser.name,
        teamId: nom.teamId,
        position: a.additionalData?.position ?? null,
        start: a.additionalData?.substitute ? null : 0,
        end: a.additionalData?.substitute ? null : matchLength,
        goals: 0,
        ownGoals: 0,
        yellow: 0,
        red: 0,
      })
    }
  }

  const get = (id, teamId) => {
    if (!players.has(id)) {
      players.set(id, {
        sportnetId: id,
        name: '',
        teamId,
        position: null,
        start: null,
        end: null,
        goals: 0,
        ownGoals: 0,
        yellow: 0,
        red: 0,
      })
    }
    return players.get(id)
  }

  for (const e of events) {
    const minute = minuteOf(e)
    if (!e.player) continue
    const p = get(e.player._id, e.team)
    switch (e.eventType) {
      case 'goal':
        if (/own|vlastn/i.test(`${e.type ?? ''}`)) p.ownGoals++
        else p.goals++
        break
      case 'yellow_card':
        p.yellow++
        break
      case 'second_yellow_card':
      case 'red_card':
        p.red++
        p.end = Math.min(p.end ?? matchLength, minute)
        break
      case 'substitution': {
        p.end = minute
        if (e.replacement) {
          const r = get(e.replacement._id, e.team)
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
    const isHome = p.teamId === home._id
    const conceded = isHome ? awayScore : homeScore
    rows.push({
      sportnetId: p.sportnetId,
      name: p.name,
      minutes: Math.max(0, Math.min(matchLength, end) - p.start),
      goals: p.goals,
      ownGoals: p.ownGoals,
      yellow: p.yellow,
      red: p.red,
      cleanSheet: conceded === 0,
    })
  }

  return {
    sportnetId: match._id,
    round: Number(match.round.name),
    homeName: home.name,
    awayName: away.name,
    homeScore,
    awayScore,
    homeTeamId: home._id,
    awayTeamId: away._id,
    players: rows,
    events: events.map((e, seq) => ({
      seq,
      minute: minuteOf(e),
      eventType: e.eventType,
      detail: e.type ?? null,
      teamId: e.team ?? null,
      playerId: e.player?._id ?? null,
      playerName: e.player?.name ?? null,
      relatedId: e.replacement?._id ?? null,
      relatedName: e.replacement?.name ?? null,
      reason: e.reason ?? null,
    })),
    teamSides: Object.fromEntries(rows.length ? [[home.name, home._id], [away.name, away._id]] : []),
    playerTeams: Object.fromEntries([...players.values()].filter((p) => p.start !== null).map((p) => [p.sportnetId, p.teamId])),
  }
}

async function main() {
  const matches = await listMatches()
  console.log(`Played matches: ${matches.length}`)
  const results = await runPool(matches, 5, async (m) => {
    try {
      return await scrapeMatch(m)
    } catch (err) {
      console.error(String(err))
      return null
    }
  })
  const ok = results.filter(Boolean).sort((a, b) => a.round - b.round)
  fs.writeFileSync(path.join(OUT, 'match-stats.json'), JSON.stringify(ok, null, 2))
  console.log(`Scraped ${ok.length}/${matches.length} matches`)
}

main().catch((err) => {
  console.error(err)
  process.exitCode = 1
})
