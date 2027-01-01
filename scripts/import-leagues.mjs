// Usage: node --env-file-if-exists=/vercel/share/.env.project scripts/import-leagues.mjs [league-slug ...]
// Loads scripts/data/<slug>.json (from scrape-leagues.mjs) into the database. Safe to re-run.
import fs from 'node:fs'
import path from 'node:path'
import pg from 'pg'
import { LEAGUES } from './leagues.mjs'
import { priceFromScore, scoreOf } from './pricing.mjs'

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL })
const DATA = path.join(process.cwd(), 'scripts', 'data')

// Data minimisation: store players as "J. Novák" (first name reduced to an initial).
function abbreviateName(fullName) {
  const name = (fullName ?? '').replace(/\s+/g, ' ').trim()
  if (!name) return name
  const [first, ...rest] = name.split(' ')
  if (rest.length === 0 || /^\p{L}\.$/u.test(first)) return name
  const initial = Array.from(first)[0].toLocaleUpperCase('sk')
  return /\p{L}/u.test(initial) ? `${initial}. ${rest.join(' ')}` : name
}

const COLORS = [
  '#1d4ed8', '#dc2626', '#15803d', '#0f172a', '#ea580c', '#7c3aed', '#0891b2', '#be185d',
  '#ca8a04', '#4d7c0f', '#9333ea', '#0e7490', '#b91c1c', '#1e40af', '#047857', '#c2410c',
]
const STRIP = /\b(telovýchovná jednota|športový klub|futbalový klub|obecný športový klub|obecný futbalový klub|mestský športový klub|futbalový oddiel|športový oddiel|tj|šk|sk|fk|ofk|osk|oŠk|fc|mšk|mfk|obfk|ofo|fo|družstevník|slovan|sokol|dospelí)\b\.?/giu

function calculatePoints(position, s) {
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

function shortNames(clubs) {
  const used = new Set()
  return clubs.map((c) => {
    const cleaned = c.name.replace(STRIP, ' ').replace(/[^\p{L}\p{N} ]/gu, ' ').trim()
    const word = cleaned.split(/\s+/).filter(Boolean).sort((a, b) => b.length - a.length)[0] ?? c.name
    const ascii = word.normalize('NFD').replace(/\p{M}/gu, '').toUpperCase()
    let short = ascii.slice(0, 3)
    let n = 2
    while (used.has(short)) short = `${ascii.slice(0, 3)}${n++}`
    used.add(short)
    return short
  })
}

async function importLeague(def, sortOrder) {
  const file = path.join(DATA, `${def.slug}.json`)
  if (!fs.existsSync(file)) {
    console.log(`[${def.slug}] no data file, skipping`)
    return
  }
  const data = JSON.parse(fs.readFileSync(file, 'utf8'))
  const client = await pool.connect()
  try {
    await client.query('BEGIN')

    const { rows: [league] } = await client.query(
      `INSERT INTO leagues (slug, name, tier, group_name, federation, sort_order) VALUES ($1,$2,$3,$4,$5,$6)
       ON CONFLICT (slug) DO UPDATE SET name=excluded.name, tier=excluded.tier, group_name=excluded.group_name, federation=excluded.federation, sort_order=excluded.sort_order
       RETURNING id`,
      [def.slug, def.name, def.tier, def.group, def.federation, sortOrder],
    )
    const leagueId = league.id

    const clubsSorted = [...data.clubs].sort((a, b) => a.name.localeCompare(b.name, 'sk'))
    const shorts = shortNames(clubsSorted)
    const clubIdByOrg = new Map()
    for (const [i, c] of clubsSorted.entries()) {
      const { rows: [row] } = await client.query(
        `INSERT INTO clubs (league_id, org_id, org_slug, name, short_name, color, logo_url) VALUES ($1,$2,$3,$4,$5,$6,$7)
         ON CONFLICT (league_id, org_id) DO UPDATE SET name=excluded.name, org_slug=excluded.org_slug, logo_url=COALESCE(excluded.logo_url, clubs.logo_url)
         RETURNING id`,
        [leagueId, c.orgId, c.orgSlug, c.name, shorts[i], COLORS[i % COLORS.length], c.logo ?? null],
      )
      clubIdByOrg.set(c.orgId, row.id)
    }

    const fixtures = data.fixtures.filter((f) => clubIdByOrg.has(f.homeOrgId) && clubIdByOrg.has(f.awayOrgId))
    const roundByMatch = new Map(fixtures.map((f) => [f.sportnetId, f.round]))
    const maxPlayedRound = fixtures.reduce((m, f) => (f.homeScore !== null ? Math.max(m, f.round) : m), 0)

    // Match details use internal org ids; fixtures and rosters use futbalnet slugs.
    const slugBySportnet = new Map()
    for (const [orgSlug, list] of Object.entries(data.roster)) {
      for (const p of list) slugBySportnet.set(p.sportnetId, orgSlug)
    }
    const fixtureById = new Map(fixtures.map((f) => [f.sportnetId, f]))
    const slugByInternal = new Map()
    for (const m of data.matches) {
      const f = fixtureById.get(m.sportnetId)
      if (!f) continue
      for (const p of m.players) {
        const slug = slugBySportnet.get(p.sportnetId)
        if (slug && (slug === f.homeOrgId || slug === f.awayOrgId)) slugByInternal.set(p.orgId, slug)
      }
    }
    for (const m of data.matches) {
      const f = fixtureById.get(m.sportnetId)
      if (!f) continue
      const ids = [...new Set([...m.players.map((p) => p.orgId), ...m.events.map((e) => e.orgId).filter(Boolean)])]
      const unknown = ids.filter((id) => !slugByInternal.has(id))
      const known = ids.filter((id) => slugByInternal.has(id))
      if (unknown.length === 1 && known.length === 1) {
        const other = slugByInternal.get(known[0]) === f.homeOrgId ? f.awayOrgId : f.homeOrgId
        slugByInternal.set(unknown[0], other)
      }
    }
    for (const m of data.matches) {
      for (const p of m.players) p.orgId = slugByInternal.get(p.orgId) ?? p.orgId
      for (const e of m.events) if (e.orgId) e.orgId = slugByInternal.get(e.orgId) ?? e.orgId
    }

    // Aggregate stats from match details.
    const key = (orgId, sportnetId) => `${orgId}|${sportnetId}`
    const people = new Map()
    for (const [orgId, list] of Object.entries(data.roster)) {
      for (const p of list) {
        people.set(key(orgId, p.sportnetId), {
          orgId,
          sportnetId: p.sportnetId,
          name: p.name,
          slug: p.slug,
          position: p.position,
          appearances: 0,
          minutes: 0,
          goals: 0,
          yellowCards: 0,
          secondYellowCards: 0,
          redCards: 0,
        })
      }
    }
    const perRound = new Map() // key|round -> stats
    for (const m of data.matches) {
      const round = roundByMatch.get(m.sportnetId)
      if (!round) continue
      for (const r of m.players) {
        if (!clubIdByOrg.has(r.orgId)) continue
        const k = key(r.orgId, r.sportnetId)
        let person = people.get(k)
        if (!person) {
          person = {
            orgId: r.orgId,
            sportnetId: r.sportnetId,
            name: r.name || 'Neznámy hráč',
            slug: null,
            position: r.nomPosition ?? 'MID',
            appearances: 0,
            minutes: 0,
            goals: 0,
            yellowCards: 0,
            secondYellowCards: 0,
            redCards: 0,
          }
          people.set(k, person)
        }
        if (r.minutes > 0) person.appearances++
        person.minutes += r.minutes
        person.goals += r.goals
        person.yellowCards += r.yellow - r.secondYellow
        person.secondYellowCards += r.secondYellow
        person.redCards += r.red - r.secondYellow
        const rk = `${k}|${round}`
        const cur = perRound.get(rk) ?? { k, round, minutes: 0, goals: 0, assists: 0, cleanSheet: false, yellow: 0, red: 0 }
        cur.minutes += r.minutes
        cur.goals += r.goals
        cur.cleanSheet = cur.cleanSheet || r.cleanSheet
        cur.yellow += r.yellow
        cur.red += r.red
        perRound.set(rk, cur)
      }
    }

    const pointsByPerson = new Map()
    for (const s of perRound.values()) {
      const person = people.get(s.k)
      s.points = calculatePoints(person.position, s)
      pointsByPerson.set(s.k, (pointsByPerson.get(s.k) ?? 0) + s.points)
    }

    // Players (price is only set on first insert).
    const list = [...people.values()]
    const scoreFor = (p) => scoreOf(pointsByPerson.get(key(p.orgId, p.sportnetId)) ?? 0, p.minutes)
    const topScore = Math.max(0, ...list.map(scoreFor))
    const price = (p) => priceFromScore(scoreFor(p), topScore)
    const BATCH = 500
    for (let i = 0; i < list.length; i += BATCH) {
      const chunk = list.slice(i, i + BATCH)
      await client.query(
        `INSERT INTO players (club_id, name, position, price, sportnet_id, slug, appearances, minutes, goals, yellow_cards, second_yellow_cards, red_cards)
         SELECT * FROM unnest($1::int[], $2::text[], $3::text[], $4::int[], $5::text[], $6::text[], $7::int[], $8::int[], $9::int[], $10::int[], $11::int[], $12::int[])
         ON CONFLICT (club_id, sportnet_id) DO UPDATE SET
           name=excluded.name, position=excluded.position, slug=excluded.slug,
           appearances=excluded.appearances, minutes=excluded.minutes, goals=excluded.goals,
           yellow_cards=excluded.yellow_cards, second_yellow_cards=excluded.second_yellow_cards, red_cards=excluded.red_cards`,
        [
          chunk.map((p) => clubIdByOrg.get(p.orgId)),
          chunk.map((p) => abbreviateName(p.name)),
          chunk.map((p) => p.position),
          chunk.map(price),
          chunk.map((p) => p.sportnetId),
          chunk.map((p) => p.slug),
          chunk.map((p) => p.appearances),
          chunk.map((p) => p.minutes),
          chunk.map((p) => p.goals),
          chunk.map((p) => p.yellowCards),
          chunk.map((p) => p.secondYellowCards),
          chunk.map((p) => p.redCards),
        ],
      )
    }
    const clubIds = [...clubIdByOrg.values()]
    const { rows: playerRows } = await client.query(
      'SELECT id, club_id, sportnet_id FROM players WHERE club_id = ANY($1)',
      [clubIds],
    )
    const playerId = new Map(playerRows.map((r) => [`${r.club_id}|${r.sportnet_id}`, r.id]))
    const pid = (orgId, sportnetId) => playerId.get(`${clubIdByOrg.get(orgId)}|${sportnetId}`) ?? null

    // Fixtures.
    const fixtureIdBySportnet = new Map()
    for (let i = 0; i < fixtures.length; i += BATCH) {
      const chunk = fixtures.slice(i, i + BATCH)
      const { rows } = await client.query(
        `INSERT INTO fixtures (league_id, sportnet_id, round, kickoff, home_club_id, away_club_id, home_score, away_score, status, venue)
         SELECT $1, * FROM unnest($2::text[], $3::int[], $4::timestamptz[], $5::int[], $6::int[], $7::int[], $8::int[], $9::text[], $10::text[])
         ON CONFLICT (sportnet_id) DO UPDATE SET
           round=excluded.round, kickoff=excluded.kickoff, home_club_id=excluded.home_club_id, away_club_id=excluded.away_club_id,
           home_score=excluded.home_score, away_score=excluded.away_score, status=excluded.status, venue=excluded.venue
         RETURNING id, sportnet_id`,
        [
          leagueId,
          chunk.map((f) => f.sportnetId),
          chunk.map((f) => f.round),
          chunk.map((f) => f.kickoff),
          chunk.map((f) => clubIdByOrg.get(f.homeOrgId)),
          chunk.map((f) => clubIdByOrg.get(f.awayOrgId)),
          chunk.map((f) => f.homeScore),
          chunk.map((f) => f.awayScore),
          chunk.map((f) => f.status),
          chunk.map((f) => f.venue),
        ],
      )
      for (const r of rows) fixtureIdBySportnet.set(r.sportnet_id, r.id)
    }

    // Gameweeks.
    const rounds = [...new Set(fixtures.map((f) => f.round))].sort((a, b) => a - b)
    for (const round of rounds) {
      const first = fixtures
        .filter((f) => f.round === round)
        .reduce((min, f) => (f.kickoff < min ? f.kickoff : min), '9999')
      const deadline = new Date(new Date(first).getTime() - 60 * 60 * 1000)
      await client.query(
        `INSERT INTO gameweeks (league_id, id, deadline, finished) VALUES ($1,$2,$3,$4)
         ON CONFLICT (league_id, id) DO UPDATE SET deadline=excluded.deadline, finished=excluded.finished`,
        [leagueId, round, deadline, round <= maxPlayedRound],
      )
    }

    // Player stats.
    const stats = [...perRound.values()].map((s) => {
      const person = people.get(s.k)
      return { ...s, playerId: pid(person.orgId, person.sportnetId) }
    }).filter((s) => s.playerId)
    for (let i = 0; i < stats.length; i += BATCH) {
      const chunk = stats.slice(i, i + BATCH)
      await client.query(
        `INSERT INTO player_stats (player_id, gameweek_id, minutes, goals, assists, clean_sheet, yellow, red, points)
         SELECT * FROM unnest($1::int[], $2::int[], $3::int[], $4::int[], $5::int[], $6::boolean[], $7::int[], $8::int[], $9::int[])
         ON CONFLICT (player_id, gameweek_id) DO UPDATE SET
           minutes=excluded.minutes, goals=excluded.goals, assists=excluded.assists, clean_sheet=excluded.clean_sheet,
           yellow=excluded.yellow, red=excluded.red, points=excluded.points`,
        [
          chunk.map((s) => s.playerId),
          chunk.map((s) => s.round),
          chunk.map((s) => s.minutes),
          chunk.map((s) => s.goals),
          chunk.map((s) => s.assists),
          chunk.map((s) => s.cleanSheet),
          chunk.map((s) => s.yellow),
          chunk.map((s) => s.red),
          chunk.map((s) => s.points),
        ],
      )
    }

    // Match events.
    const fixtureIds = [...fixtureIdBySportnet.values()]
    await client.query('DELETE FROM match_events WHERE fixture_id = ANY($1)', [fixtureIds])
    const events = []
    for (const m of data.matches) {
      const fixtureId = fixtureIdBySportnet.get(m.sportnetId)
      if (!fixtureId) continue
      for (const e of m.events) {
        events.push({
          fixtureId,
          seq: e.seq,
          minute: e.minute,
          eventType: e.eventType,
          detail: e.detail,
          clubId: e.orgId ? (clubIdByOrg.get(e.orgId) ?? null) : null,
          playerName: e.playerName,
          playerId: e.playerId && e.orgId ? pid(e.orgId, e.playerId) : null,
          relatedName: e.relatedName,
          reason: e.reason,
        })
      }
    }
    for (let i = 0; i < events.length; i += 1000) {
      const chunk = events.slice(i, i + 1000)
      await client.query(
        `INSERT INTO match_events (fixture_id, seq, minute, event_type, detail, club_id, player_name, player_id, related_name, reason)
         SELECT * FROM unnest($1::int[], $2::int[], $3::int[], $4::text[], $5::text[], $6::int[], $7::text[], $8::int[], $9::text[], $10::text[])`,
        [
          chunk.map((e) => e.fixtureId),
          chunk.map((e) => e.seq),
          chunk.map((e) => e.minute),
          chunk.map((e) => e.eventType),
          chunk.map((e) => e.detail),
          chunk.map((e) => e.clubId),
          chunk.map((e) => (e.playerName ? abbreviateName(e.playerName) : e.playerName)),
          chunk.map((e) => e.playerId),
          chunk.map((e) => (e.relatedName ? abbreviateName(e.relatedName) : e.relatedName)),
          chunk.map((e) => e.reason),
        ],
      )
    }

    await client.query('COMMIT')
    console.log(
      `[${def.slug}] clubs ${clubsSorted.length}, players ${list.length}, fixtures ${fixtures.length}, rounds ${rounds.length} (played ${maxPlayedRound}), stats ${stats.length}, events ${events.length}`,
    )
  } catch (err) {
    await client.query('ROLLBACK')
    throw err
  } finally {
    client.release()
  }
}

const wanted = process.argv.slice(2)
for (const [i, def] of LEAGUES.entries()) {
  if (wanted.length && !wanted.includes(def.slug)) continue
  await importLeague(def, i)
}
await pool.end()
