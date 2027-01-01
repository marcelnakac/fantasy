import type { PoolClient } from 'pg'
import { LEAGUES } from '@/scripts/leagues.mjs'
import { pool } from '@/lib/db'
import { calculatePoints, type Position } from '@/lib/game'
import { abbreviateName } from '@/lib/names'
import {
  clearCompetitionCache,
  listCompetitionMatches,
  matchSides,
  scrapeMatch,
  type MatchDetail,
  type SportnetMatch,
} from './sportnet'

const MIN_PRICE = 40
const PLAYED_STATUSES = new Set(['ODOHRATY', 'KONTUMOVANY'])
const MATCH_DURATION_MIN = 90

export type SyncMode = 'live' | 'full'

export type SyncSummary = {
  mode: SyncMode
  leagues: number
  fixturesChanged: number
  matchesImported: number
  errors: string[]
  timedOut: boolean
}

type LeagueDef = (typeof LEAGUES)[number]
type LeagueRow = { id: number; slug: string }

type FixtureRow = {
  id: number
  sportnet_id: string
  round: number
  kickoff: Date
  home_score: number | null
  away_score: number | null
  status: string | null
  venue: string | null
  details_synced_at: Date | null
}

const INTERVAL_SECONDS: Record<SyncMode, number> = {
  live: 14 * 60,
  full: 23 * 60 * 60,
}

/**
 * Atomically claims the right to run a sync. Only one caller per interval wins, so
 * page views, cron and manual calls can never start overlapping or excessive runs.
 */
export async function claimSyncRun(mode: SyncMode): Promise<boolean> {
  const { rowCount } = await pool.query(
    `INSERT INTO app_sync_state AS s (id, started_at) VALUES ($1, now())
     ON CONFLICT (id) DO UPDATE SET started_at = now()
     WHERE s.started_at < now() - make_interval(secs => $2)`,
    [mode, INTERVAL_SECONDS[mode]],
  )
  return (rowCount ?? 0) > 0
}

export async function getLastResultsUpdate(leagueId?: number): Promise<Date | null> {
  try {
    const { rows } = leagueId
      ? await pool.query<{ at: Date | null }>('SELECT last_synced_at AS at FROM leagues WHERE id = $1', [leagueId])
      : await pool.query<{ at: Date | null }>('SELECT MAX(last_synced_at) AS at FROM leagues')
    return rows[0]?.at ?? null
  } catch {
    return null
  }
}

async function runPool<T>(items: T[], size: number, worker: (item: T) => Promise<void>) {
  let next = 0
  await Promise.all(
    Array.from({ length: Math.min(size, items.length) }, async () => {
      while (next < items.length) await worker(items[next++])
    }),
  )
}

function sameTime(a: Date, b: Date) {
  return a.getTime() === b.getTime()
}

async function refreshGameweeks(client: PoolClient, leagueId: number) {
  await client.query(
    `INSERT INTO gameweeks (league_id, id, deadline, finished)
     SELECT $1, f.round, MIN(f.kickoff) - interval '1 hour',
            f.round <= (SELECT COALESCE(MAX(round), 0) FROM fixtures WHERE league_id = $1 AND home_score IS NOT NULL)
     FROM fixtures f WHERE f.league_id = $1
     GROUP BY f.round
     ON CONFLICT (league_id, id) DO UPDATE SET deadline = excluded.deadline, finished = excluded.finished`,
    [leagueId],
  )
}

type LeagueContext = {
  leagueId: number
  clubByOrg: Map<string, number>
  playerByKey: Map<string, { id: number; position: Position }>
}

async function importMatch(
  client: PoolClient,
  ctx: LeagueContext,
  fixture: FixtureRow,
  match: SportnetMatch,
  detail: MatchDetail,
) {
  const { home, away } = matchSides(match)
  const homeClub = ctx.clubByOrg.get(home?.organization?._id ?? '')
  const awayClub = ctx.clubByOrg.get(away?.organization?._id ?? '')
  if (!home || !away || !homeClub || !awayClub) throw new Error('Unknown clubs')
  const clubByTeam = new Map<string, number>([
    [home._id, homeClub],
    [away._id, awayClub],
  ])

  await client.query('BEGIN')
  try {
    const rows: {
      playerId: number
      position: Position
      minutes: number
      goals: number
      yellow: number
      secondYellow: number
      red: number
      cleanSheet: boolean
      points: number
    }[] = []
    const playerIdByRow = new Map<string, number>()

    for (const r of detail.players) {
      const clubId = clubByTeam.get(r.teamId)
      if (!clubId) continue
      const key = `${clubId}|${r.sportnetId}`
      let player = ctx.playerByKey.get(key)
      if (!player) {
        const position = (r.position ?? 'MID') as Position
        const { rows: inserted } = await client.query<{ id: number }>(
          `INSERT INTO players (club_id, name, position, price, sportnet_id)
           VALUES ($1, $2, $3, $4, $5)
           ON CONFLICT (club_id, sportnet_id) DO UPDATE SET name = excluded.name
           RETURNING id`,
          [clubId, abbreviateName(r.name) || 'Neznámy hráč', position, MIN_PRICE, r.sportnetId],
        )
        player = { id: inserted[0].id, position }
        ctx.playerByKey.set(key, player)
      }
      playerIdByRow.set(`${r.teamId}|${r.sportnetId}`, player.id)
      const stats = {
        minutes: r.minutes,
        goals: r.goals,
        assists: 0,
        cleanSheet: r.cleanSheet,
        yellow: r.yellow,
        red: r.red,
      }
      rows.push({
        playerId: player.id,
        position: player.position,
        ...stats,
        secondYellow: r.secondYellow,
        points: calculatePoints(player.position, stats),
      })
    }

    if (rows.length > 0) {
      await client.query(
        `INSERT INTO player_stats (player_id, gameweek_id, minutes, goals, assists, clean_sheet, yellow, red, points)
         SELECT v.player_id, $1, v.minutes, v.goals, 0, v.clean_sheet, v.yellow, v.red, v.points
         FROM unnest($2::int[], $3::int[], $4::int[], $5::boolean[], $6::int[], $7::int[], $8::int[])
           AS v(player_id, minutes, goals, clean_sheet, yellow, red, points)
         ON CONFLICT (player_id, gameweek_id) DO UPDATE SET
           minutes = player_stats.minutes + excluded.minutes,
           goals = player_stats.goals + excluded.goals,
           clean_sheet = player_stats.clean_sheet OR excluded.clean_sheet,
           yellow = player_stats.yellow + excluded.yellow,
           red = player_stats.red + excluded.red,
           points = player_stats.points + excluded.points`,
        [
          fixture.round,
          rows.map((r) => r.playerId),
          rows.map((r) => r.minutes),
          rows.map((r) => r.goals),
          rows.map((r) => r.cleanSheet),
          rows.map((r) => r.yellow),
          rows.map((r) => r.red),
          rows.map((r) => r.points),
        ],
      )

      await client.query(
        `UPDATE players p SET
           appearances = p.appearances + v.appearances,
           minutes = p.minutes + v.minutes,
           goals = p.goals + v.goals,
           yellow_cards = p.yellow_cards + v.yellow,
           second_yellow_cards = p.second_yellow_cards + v.second_yellow,
           red_cards = p.red_cards + v.red
         FROM unnest($1::int[], $2::int[], $3::int[], $4::int[], $5::int[], $6::int[], $7::int[])
           AS v(id, appearances, minutes, goals, yellow, second_yellow, red)
         WHERE p.id = v.id`,
        [
          rows.map((r) => r.playerId),
          rows.map((r) => (r.minutes > 0 ? 1 : 0)),
          rows.map((r) => r.minutes),
          rows.map((r) => r.goals),
          rows.map((r) => r.yellow - r.secondYellow),
          rows.map((r) => r.secondYellow),
          rows.map((r) => r.red - r.secondYellow),
        ],
      )
    }

    await client.query('DELETE FROM match_events WHERE fixture_id = $1', [fixture.id])
    const events = detail.events.map((e) => ({
      ...e,
      clubId: e.teamId ? (clubByTeam.get(e.teamId) ?? null) : null,
      playerDbId: e.playerId && e.teamId ? (playerIdByRow.get(`${e.teamId}|${e.playerId}`) ?? null) : null,
    }))
    if (events.length > 0) {
      await client.query(
        `INSERT INTO match_events (fixture_id, seq, minute, event_type, detail, club_id, player_name, player_id, related_name, reason)
         SELECT $1, * FROM unnest($2::int[], $3::int[], $4::text[], $5::text[], $6::int[], $7::text[], $8::int[], $9::text[], $10::text[])`,
        [
          fixture.id,
          events.map((e) => e.seq),
          events.map((e) => e.minute),
          events.map((e) => e.eventType),
          events.map((e) => e.detail),
          events.map((e) => e.clubId),
          events.map((e) => (e.playerName ? abbreviateName(e.playerName) : null)),
          events.map((e) => e.playerDbId),
          events.map((e) => (e.relatedName ? abbreviateName(e.relatedName) : null)),
          events.map((e) => e.reason),
        ],
      )
    }

    await client.query('UPDATE fixtures SET details_synced_at = now() WHERE id = $1', [fixture.id])
    await client.query('COMMIT')
  } catch (error) {
    await client.query('ROLLBACK')
    throw error
  }
}

async function syncLeague(
  league: LeagueRow,
  def: LeagueDef,
  deadline: number,
  summary: SyncSummary,
): Promise<void> {
  const all = await listCompetitionMatches(def.appSpace, def.competitionId)
  const raw = all.filter((m) => m.competitionPart?._id === def.partId && matchSides(m).home && matchSides(m).away)

  const client = await pool.connect()
  try {
    const { rows: clubRows } = await client.query<{ id: number; org_id: string }>(
      'SELECT id, org_id FROM clubs WHERE league_id = $1',
      [league.id],
    )
    const clubByOrg = new Map(clubRows.map((c) => [c.org_id, c.id]))

    const { rows: fixtureRows } = await client.query<FixtureRow>(
      `SELECT id, sportnet_id, round, kickoff, home_score, away_score, status, venue, details_synced_at
       FROM fixtures WHERE league_id = $1`,
      [league.id],
    )
    const fixtureBySportnet = new Map(fixtureRows.map((f) => [f.sportnet_id, f]))

    const pending: { fixture: FixtureRow; match: SportnetMatch }[] = []

    for (const m of raw) {
      const { home, away } = matchSides(m)
      const homeClub = clubByOrg.get(home?.organization?._id ?? '')
      const awayClub = clubByOrg.get(away?.organization?._id ?? '')
      const round = Number(m.round?.name) || 0
      if (!homeClub || !awayClub || round <= 0 || !m.startDate) continue

      const forfeited = m.__issfMatchStatus === 'KONTUMOVANY' && Array.isArray(m.contumationScore)
      const played = m.closed === true
      const [hs, as] = (forfeited ? m.contumationScore : m.score) ?? []
      const homeScore = played && Number.isInteger(hs) ? (hs as number) : null
      const awayScore = played && Number.isInteger(as) ? (as as number) : null
      const kickoff = new Date(m.startDate)
      const status = m.__issfMatchStatus ?? null
      const venue = m.sportGround?.sportObjectName ?? null

      let fixture = fixtureBySportnet.get(m._id)
      if (!fixture) {
        const { rows } = await client.query<FixtureRow>(
          `INSERT INTO fixtures (league_id, sportnet_id, round, kickoff, home_club_id, away_club_id, home_score, away_score, status, venue)
           VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
           ON CONFLICT (sportnet_id) DO NOTHING
           RETURNING id, sportnet_id, round, kickoff, home_score, away_score, status, venue, details_synced_at`,
          [league.id, m._id, round, kickoff, homeClub, awayClub, homeScore, awayScore, status, venue],
        )
        if (!rows[0]) continue
        fixture = rows[0]
        summary.fixturesChanged++
      } else if (
        fixture.round !== round ||
        !sameTime(fixture.kickoff, kickoff) ||
        fixture.home_score !== homeScore ||
        fixture.away_score !== awayScore ||
        fixture.status !== status ||
        fixture.venue !== venue
      ) {
        await client.query(
          `UPDATE fixtures SET round = $2, kickoff = $3, home_score = $4, away_score = $5, status = $6, venue = $7 WHERE id = $1`,
          [fixture.id, round, kickoff, homeScore, awayScore, status, venue],
        )
        fixture = { ...fixture, round, kickoff, home_score: homeScore, away_score: awayScore, status, venue }
        summary.fixturesChanged++
      }

      if (
        !fixture.details_synced_at &&
        m.closed === true &&
        m.detailUrl &&
        PLAYED_STATUSES.has(m.__issfMatchStatus ?? '')
      ) {
        pending.push({ fixture, match: m })
      }
    }

    await refreshGameweeks(client, league.id)

    if (pending.length > 0) {
      const { rows: playerRows } = await client.query<{
        id: number
        club_id: number
        sportnet_id: string
        position: Position
      }>(
        `SELECT p.id, p.club_id, p.sportnet_id, p.position FROM players p
         JOIN clubs c ON c.id = p.club_id WHERE c.league_id = $1 AND p.sportnet_id IS NOT NULL`,
        [league.id],
      )
      const ctx: LeagueContext = {
        leagueId: league.id,
        clubByOrg,
        playerByKey: new Map(playerRows.map((p) => [`${p.club_id}|${p.sportnet_id}`, { id: p.id, position: p.position }])),
      }

      await runPool(pending, 4, async ({ fixture, match }) => {
        if (Date.now() > deadline) {
          summary.timedOut = true
          return
        }
        try {
          const detail = await scrapeMatch(match)
          if (!detail) return
          await importMatch(client, ctx, fixture, match, detail)
          summary.matchesImported++
        } catch (error) {
          summary.errors.push(`${league.slug}/${match._id}: ${error instanceof Error ? error.message : String(error)}`)
        }
      })
    }

    await client.query('UPDATE leagues SET last_synced_at = now() WHERE id = $1', [league.id])
  } finally {
    client.release()
  }
}

/**
 * Pulls fresh fixtures, results and match details from the public sportnet API.
 *  - "live": only leagues that have a recently kicked-off match without imported details.
 *  - "full": every league, stalest first (catches rescheduled matches and new fixtures).
 * Imports are idempotent: a match's player stats are added exactly once (details_synced_at).
 */
export async function syncResults({
  mode,
  budgetMs = 240_000,
}: {
  mode: SyncMode
  budgetMs?: number
}): Promise<SyncSummary> {
  const deadline = Date.now() + budgetMs
  const summary: SyncSummary = { mode, leagues: 0, fixturesChanged: 0, matchesImported: 0, errors: [], timedOut: false }
  clearCompetitionCache()

  const { rows } = await pool.query<LeagueRow>(
    mode === 'live'
      ? `SELECT l.id, l.slug FROM leagues l
         WHERE EXISTS (
           SELECT 1 FROM fixtures f
           WHERE f.league_id = l.id AND f.details_synced_at IS NULL
             AND f.kickoff < now() - make_interval(mins => $1)
             AND f.kickoff > now() - interval '21 days'
         )
         ORDER BY l.last_synced_at NULLS FIRST`
      : `SELECT l.id, l.slug FROM leagues l ORDER BY l.last_synced_at NULLS FIRST`,
    mode === 'live' ? [MATCH_DURATION_MIN + 15] : [],
  )
  const defBySlug = new Map(LEAGUES.map((l) => [l.slug, l]))

  await runPool(rows, 4, async (league) => {
    const def = defBySlug.get(league.slug)
    if (!def) return
    if (Date.now() > deadline) {
      summary.timedOut = true
      return
    }
    try {
      await syncLeague(league, def, deadline, summary)
      summary.leagues++
    } catch (error) {
      summary.errors.push(`${league.slug}: ${error instanceof Error ? error.message : String(error)}`)
    }
  })

  await pool.query(`UPDATE app_sync_state SET finished_at = now() WHERE id = $1`, [mode])
  clearCompetitionCache()
  if (summary.errors.length > 0) console.error('[sync-results]', summary.errors.slice(0, 10))
  return summary
}
