import { and, asc, eq, gt, sql } from 'drizzle-orm'
import { notFound } from 'next/navigation'
import { headers } from 'next/headers'
import { cache } from 'react'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { clubs, fantasyTeams, gameweeks, leagues } from '@/lib/db/schema'
import type { MarketPlayer, Position, SquadSelection } from '@/lib/game'

export const getSession = cache(async () => {
  return auth.api.getSession({ headers: await headers() })
})

export const getLeagues = cache(async () => {
  return db.select().from(leagues).orderBy(asc(leagues.sortOrder))
})

export const getLeague = cache(async (slug: string) => {
  const [league] = await db.select().from(leagues).where(eq(leagues.slug, slug)).limit(1)
  if (!league) notFound()
  return league
})

export const getMyTeams = cache(async () => {
  const session = await getSession()
  if (!session?.user) return []
  return db.select().from(fantasyTeams).where(eq(fantasyTeams.userId, session.user.id))
})

export const getMyTeam = cache(async (leagueId: number) => {
  const teams = await getMyTeams()
  return teams.find((t) => t.leagueId === leagueId) ?? null
})

export type LeagueSummary = {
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
  nextDeadline: Date | null
}

export const getLeagueSummaries = cache(async (): Promise<LeagueSummary[]> => {
  const result = await db.execute<{
    id: number
    slug: string
    name: string
    tier: number
    group_name: string
    federation: string
    club_count: number
    manager_count: number
    played_rounds: number
    total_rounds: number
    next_deadline: string | null
  }>(sql`
    SELECT l.id, l.slug, l.name, l.tier, l.group_name, l.federation,
      (SELECT COUNT(*) FROM clubs c WHERE c.league_id = l.id)::int AS club_count,
      (SELECT COUNT(*) FROM fantasy_teams t WHERE t.league_id = l.id)::int AS manager_count,
      (SELECT COUNT(*) FROM gameweeks g WHERE g.league_id = l.id AND g.finished)::int AS played_rounds,
      (SELECT COUNT(*) FROM gameweeks g WHERE g.league_id = l.id)::int AS total_rounds,
      (SELECT MIN(g.deadline) FROM gameweeks g WHERE g.league_id = l.id AND g.deadline > now()) AS next_deadline
    FROM leagues l
    ORDER BY l.sort_order ASC
  `)
  return result.rows.map((r) => ({
    id: r.id,
    slug: r.slug,
    name: r.name,
    tier: r.tier,
    groupName: r.group_name,
    federation: r.federation,
    clubCount: r.club_count,
    managerCount: r.manager_count,
    playedRounds: r.played_rounds,
    totalRounds: r.total_rounds,
    nextDeadline: r.next_deadline ? new Date(r.next_deadline) : null,
  }))
})

export async function getNextGameweek(leagueId: number) {
  const [gw] = await db
    .select()
    .from(gameweeks)
    .where(and(eq(gameweeks.leagueId, leagueId), gt(gameweeks.deadline, new Date())))
    .orderBy(asc(gameweeks.id))
    .limit(1)
  return gw ?? null
}

export async function getGameweeks(leagueId: number) {
  return db.select().from(gameweeks).where(eq(gameweeks.leagueId, leagueId)).orderBy(asc(gameweeks.id))
}

export async function getClubs(leagueId: number) {
  return db.select().from(clubs).where(eq(clubs.leagueId, leagueId)).orderBy(asc(clubs.name))
}

export const getMarketPlayers = cache(async (leagueId: number): Promise<MarketPlayer[]> => {
  const result = await db.execute<{
    id: number
    name: string
    position: Position
    price: number
    club_id: number
    club_name: string
    club_short: string
    club_color: string
    club_logo: string | null
    total_points: number
    last_points: number
    goals: number
    assists: number
  }>(sql`
    SELECT p.id, p.name, p.position, p.price,
      c.id AS club_id, c.name AS club_name, c.short_name AS club_short, c.color AS club_color, c.logo_url AS club_logo,
      COALESCE(SUM(s.points), 0)::int AS total_points,
      COALESCE(SUM(s.goals), 0)::int AS goals,
      COALESCE(SUM(s.assists), 0)::int AS assists,
      COALESCE(SUM(s.points) FILTER (
        WHERE s.gameweek_id = (
          SELECT MAX(s2.gameweek_id) FROM player_stats s2
          JOIN players p2 ON p2.id = s2.player_id
          JOIN clubs c2 ON c2.id = p2.club_id
          WHERE c2.league_id = ${leagueId}
        )
      ), 0)::int AS last_points
    FROM players p
    JOIN clubs c ON c.id = p.club_id
    LEFT JOIN player_stats s ON s.player_id = p.id
    WHERE c.league_id = ${leagueId}
    GROUP BY p.id, c.id
    ORDER BY total_points DESC, p.price DESC
  `)
  return result.rows.map((r) => ({
    id: r.id,
    name: r.name,
    position: r.position,
    price: r.price,
    clubId: r.club_id,
    clubName: r.club_name,
    clubShort: r.club_short,
    clubColor: r.club_color,
    clubLogo: r.club_logo,
    totalPoints: r.total_points,
    lastPoints: r.last_points,
    goals: r.goals,
    assists: r.assists,
  }))
})

export async function getSelection(
  teamId: number,
  gameweekId: number,
): Promise<SquadSelection> {
  const result = await db.execute<{
    player_id: number
    is_starter: boolean
    is_captain: boolean
  }>(sql`
    SELECT player_id, is_starter, is_captain FROM picks
    WHERE team_id = ${teamId}
      AND gameweek_id = (
        SELECT MAX(gameweek_id) FROM picks
        WHERE team_id = ${teamId} AND gameweek_id <= ${gameweekId}
      )
  `)
  return {
    squad: result.rows.map((r) => r.player_id),
    starters: result.rows.filter((r) => r.is_starter).map((r) => r.player_id),
    captainId: result.rows.find((r) => r.is_captain)?.player_id ?? null,
  }
}

export type LeaderboardRow = {
  id: number
  name: string
  manager: string
  total: number
  last: number
}

export async function getLeaderboard(
  leagueId: number,
  limit = 100,
  groupId?: number,
): Promise<LeaderboardRow[]> {
  const groupFilter = groupId
    ? sql`AND t.id IN (SELECT gm.team_id FROM group_members gm WHERE gm.group_id = ${groupId})`
    : sql``
  const result = await db.execute<{
    id: number
    name: string
    manager: string
    total: number
    last: number
  }>(sql`
    WITH scored_gw AS (
      SELECT DISTINCT s.gameweek_id AS id FROM player_stats s
      JOIN players p ON p.id = s.player_id
      JOIN clubs c ON c.id = p.club_id
      WHERE c.league_id = ${leagueId}
    ),
    effective AS (
      SELECT t.id AS team_id, g.id AS gw_id,
        (SELECT MAX(p.gameweek_id) FROM picks p
          WHERE p.team_id = t.id AND p.gameweek_id <= g.id) AS src
      FROM fantasy_teams t CROSS JOIN scored_gw g
      WHERE t.league_id = ${leagueId} ${groupFilter}
    )
    SELECT t.id, t.name, u.name AS manager,
      COALESCE(SUM(s.points * CASE WHEN pk.is_captain THEN 2 ELSE 1 END), 0)::int AS total,
      COALESCE(SUM(s.points * CASE WHEN pk.is_captain THEN 2 ELSE 1 END)
        FILTER (WHERE e.gw_id = (SELECT MAX(id) FROM scored_gw)), 0)::int AS last
    FROM fantasy_teams t
    JOIN "user" u ON u.id = t."userId"
    LEFT JOIN effective e ON e.team_id = t.id
    LEFT JOIN picks pk ON pk.team_id = t.id AND pk.gameweek_id = e.src AND pk.is_starter
    LEFT JOIN player_stats s ON s.player_id = pk.player_id AND s.gameweek_id = e.gw_id
    WHERE t.league_id = ${leagueId} ${groupFilter}
    GROUP BY t.id, t.name, u.name
    ORDER BY total DESC, t.created_at ASC
    LIMIT ${limit}
  `)
  return result.rows
}

export type GroupSummary = {
  id: number
  name: string
  code: string
  ownerUserId: string
  leagueId: number
  memberCount: number
  myRank: number | null
}

export const getMyGroups = cache(async (leagueId: number): Promise<GroupSummary[]> => {
  const team = await getMyTeam(leagueId)
  if (!team) return []
  const result = await db.execute<{
    id: number
    name: string
    code: string
    owner_user_id: string
    league_id: number
    member_count: number
  }>(sql`
    SELECT g.id, g.name, g.code, g.owner_user_id, g.league_id,
      (SELECT COUNT(*) FROM group_members m WHERE m.group_id = g.id)::int AS member_count
    FROM groups g
    JOIN group_members gm ON gm.group_id = g.id
    WHERE gm.team_id = ${team.id} AND g.league_id = ${leagueId}
    ORDER BY gm.joined_at ASC
  `)
  const rankings = await Promise.all(
    result.rows.map((g) => getLeaderboard(leagueId, 1000, g.id)),
  )
  return result.rows.map((g, i) => {
    const idx = rankings[i].findIndex((r) => r.id === team.id)
    return {
      id: g.id,
      name: g.name,
      code: g.code,
      ownerUserId: g.owner_user_id,
      leagueId: g.league_id,
      memberCount: g.member_count,
      myRank: idx === -1 ? null : idx + 1,
    }
  })
})

export async function getGroupForMember(groupId: number, leagueId: number) {
  const team = await getMyTeam(leagueId)
  if (!team) return null
  const result = await db.execute<{
    id: number
    name: string
    code: string
    owner_user_id: string
    league_id: number
    created_at: string
  }>(sql`
    SELECT g.id, g.name, g.code, g.owner_user_id, g.league_id, g.created_at
    FROM groups g
    JOIN group_members gm ON gm.group_id = g.id
    WHERE g.id = ${groupId} AND g.league_id = ${leagueId} AND gm.team_id = ${team.id}
    LIMIT 1
  `)
  const row = result.rows[0]
  if (!row) return null
  return {
    id: row.id,
    name: row.name,
    code: row.code,
    ownerUserId: row.owner_user_id,
    leagueId: row.league_id,
  }
}

export async function getTeamHistory(teamId: number, leagueId: number) {
  const result = await db.execute<{ gw: number; points: number }>(sql`
    WITH scored_gw AS (
      SELECT DISTINCT s.gameweek_id AS id FROM player_stats s
      JOIN players p ON p.id = s.player_id
      JOIN clubs c ON c.id = p.club_id
      WHERE c.league_id = ${leagueId}
    ),
    effective AS (
      SELECT g.id AS gw_id,
        (SELECT MAX(p.gameweek_id) FROM picks p
          WHERE p.team_id = ${teamId} AND p.gameweek_id <= g.id) AS src
      FROM scored_gw g
    )
    SELECT e.gw_id AS gw,
      COALESCE(SUM(s.points * CASE WHEN pk.is_captain THEN 2 ELSE 1 END), 0)::int AS points
    FROM effective e
    LEFT JOIN picks pk ON pk.team_id = ${teamId} AND pk.gameweek_id = e.src AND pk.is_starter
    LEFT JOIN player_stats s ON s.player_id = pk.player_id AND s.gameweek_id = e.gw_id
    GROUP BY e.gw_id
    ORDER BY e.gw_id ASC
  `)
  return result.rows
}

export type FixtureRow = {
  id: number
  leagueId: number
  round: number
  kickoff: Date
  homeScore: number | null
  awayScore: number | null
  status: string | null
  venue: string | null
  homeId: number
  homeName: string
  homeShort: string
  homeColor: string
  homeLogo: string | null
  awayId: number
  awayName: string
  awayShort: string
  awayColor: string
  awayLogo: string | null
}

type FixtureDbRow = {
  id: number
  league_id: number
  round: number
  kickoff: string | Date
  home_score: number | null
  away_score: number | null
  status: string | null
  venue: string | null
  home_id: number
  home_name: string
  home_short: string
  home_color: string
  home_logo: string | null
  away_id: number
  away_name: string
  away_short: string
  away_color: string
  away_logo: string | null
}

export async function getFixtures(leagueId: number, clubId?: number): Promise<FixtureRow[]> {
  const result = await db.execute<FixtureDbRow>(sql`
    SELECT f.id, f.league_id, f.round, f.kickoff, f.home_score, f.away_score, f.status, f.venue,
      h.id AS home_id, h.name AS home_name, h.short_name AS home_short, h.color AS home_color, h.logo_url AS home_logo,
      a.id AS away_id, a.name AS away_name, a.short_name AS away_short, a.color AS away_color, a.logo_url AS away_logo
    FROM fixtures f
    JOIN clubs h ON h.id = f.home_club_id
    JOIN clubs a ON a.id = f.away_club_id
    WHERE f.league_id = ${leagueId}
    ${clubId ? sql`AND (f.home_club_id = ${clubId} OR f.away_club_id = ${clubId})` : sql``}
    ORDER BY f.round ASC, f.kickoff ASC, f.id ASC
  `)
  return result.rows.map((r) => ({
    id: r.id,
    leagueId: r.league_id,
    round: r.round,
    kickoff: new Date(r.kickoff),
    homeScore: r.home_score,
    awayScore: r.away_score,
    status: r.status,
    venue: r.venue,
    homeId: r.home_id,
    homeName: r.home_name,
    homeShort: r.home_short,
    homeColor: r.home_color,
    homeLogo: r.home_logo,
    awayId: r.away_id,
    awayName: r.away_name,
    awayShort: r.away_short,
    awayColor: r.away_color,
    awayLogo: r.away_logo,
  }))
}

export type MatchEvent = {
  id: number
  minute: number
  eventType: string
  detail: string | null
  clubId: number | null
  playerId: number | null
  playerName: string | null
  relatedId: number | null
  relatedName: string | null
  reason: string | null
}

export type PlayerMatchLogRow = {
  fixtureId: number
  round: number
  kickoff: Date
  isHome: boolean
  opponentName: string
  opponentShort: string
  ownScore: number
  opponentScore: number
  played: boolean
  minutes: number
  goals: number
  assists: number
  cleanSheet: boolean
  yellow: number
  red: number
  points: number
}

export async function getPlayerMatchLog(
  playerId: number,
  clubId: number,
  limit = 10,
): Promise<PlayerMatchLogRow[]> {
  const result = await db.execute<{
    fixture_id: number
    round: number
    kickoff: string | Date
    is_home: boolean
    opponent_name: string
    opponent_short: string
    own_score: number
    opponent_score: number
    minutes: number | null
    goals: number | null
    assists: number | null
    clean_sheet: boolean | null
    yellow: number | null
    red: number | null
    points: number | null
  }>(sql`
    SELECT f.id AS fixture_id, f.round, f.kickoff,
      (f.home_club_id = ${clubId}) AS is_home,
      o.name AS opponent_name, o.short_name AS opponent_short,
      CASE WHEN f.home_club_id = ${clubId} THEN f.home_score ELSE f.away_score END AS own_score,
      CASE WHEN f.home_club_id = ${clubId} THEN f.away_score ELSE f.home_score END AS opponent_score,
      s.minutes, s.goals, s.assists, s.clean_sheet, s.yellow, s.red, s.points
    FROM fixtures f
    JOIN clubs o ON o.id = CASE WHEN f.home_club_id = ${clubId} THEN f.away_club_id ELSE f.home_club_id END
    LEFT JOIN player_stats s ON s.player_id = ${playerId} AND s.gameweek_id = f.round
    WHERE (f.home_club_id = ${clubId} OR f.away_club_id = ${clubId})
      AND f.home_score IS NOT NULL AND f.away_score IS NOT NULL
    ORDER BY f.round DESC, f.kickoff DESC
    LIMIT ${limit}
  `)
  return result.rows.map((r) => ({
    fixtureId: r.fixture_id,
    round: r.round,
    kickoff: new Date(r.kickoff),
    isHome: r.is_home,
    opponentName: r.opponent_name,
    opponentShort: r.opponent_short,
    ownScore: r.own_score,
    opponentScore: r.opponent_score,
    played: r.points !== null && (r.minutes ?? 0) > 0,
    minutes: r.minutes ?? 0,
    goals: r.goals ?? 0,
    assists: r.assists ?? 0,
    cleanSheet: r.clean_sheet ?? false,
    yellow: r.yellow ?? 0,
    red: r.red ?? 0,
    points: r.points ?? 0,
  }))
}

export async function getFixture(id: number): Promise<FixtureRow | null> {
  const result = await db.execute<FixtureDbRow>(sql`
    SELECT f.id, f.league_id, f.round, f.kickoff, f.home_score, f.away_score, f.status, f.venue,
      h.id AS home_id, h.name AS home_name, h.short_name AS home_short, h.color AS home_color, h.logo_url AS home_logo,
      a.id AS away_id, a.name AS away_name, a.short_name AS away_short, a.color AS away_color, a.logo_url AS away_logo
    FROM fixtures f
    JOIN clubs h ON h.id = f.home_club_id
    JOIN clubs a ON a.id = f.away_club_id
    WHERE f.id = ${id}
  `)
  const r = result.rows[0]
  if (!r) return null
  return {
    id: r.id,
    leagueId: r.league_id,
    round: r.round,
    kickoff: new Date(r.kickoff),
    homeScore: r.home_score,
    awayScore: r.away_score,
    status: r.status,
    venue: r.venue,
    homeId: r.home_id,
    homeName: r.home_name,
    homeShort: r.home_short,
    homeColor: r.home_color,
    homeLogo: r.home_logo,
    awayId: r.away_id,
    awayName: r.away_name,
    awayShort: r.away_short,
    awayColor: r.away_color,
    awayLogo: r.away_logo,
  }
}

export async function getMatchEvents(fixtureId: number): Promise<MatchEvent[]> {
  const result = await db.execute<{
    id: number
    minute: number
    event_type: string
    detail: string | null
    club_id: number | null
    player_id: number | null
    player_name: string | null
    related_id: number | null
    related_name: string | null
    reason: string | null
  }>(sql`
    SELECT e.id, e.minute, e.event_type, e.detail, e.club_id,
      COALESCE(e.player_id, (
        SELECT p.id FROM players p
        WHERE p.club_id = e.club_id AND p.name = e.player_name
        ORDER BY p.id LIMIT 1
      )) AS player_id,
      e.player_name,
      COALESCE(e.related_player_id, (
        SELECT p.id FROM players p
        WHERE p.club_id = e.club_id AND p.name = e.related_name
        ORDER BY p.id LIMIT 1
      )) AS related_id,
      e.related_name, e.reason
    FROM match_events e
    WHERE e.fixture_id = ${fixtureId}
    ORDER BY e.minute ASC, e.seq ASC
  `)
  return result.rows.map((r) => ({
    id: r.id,
    minute: r.minute,
    eventType: r.event_type,
    detail: r.detail,
    clubId: r.club_id,
    playerId: r.player_id,
    playerName: r.player_name,
    relatedId: r.related_id,
    relatedName: r.related_name,
    reason: r.reason,
  }))
}

export type PlayerDetail = {
  id: number
  leagueId: number
  name: string
  position: Position
  price: number
  clubId: number
  clubName: string
  clubColor: string
  clubLogo: string | null
  sportnetId: string | null
  slug: string | null
  appearances: number
  minutes: number
  goals: number
  yellowCards: number
  secondYellowCards: number
  redCards: number
  fantasyPoints: number
}

export async function getPlayerDetail(id: number): Promise<PlayerDetail | null> {
  const result = await db.execute<{
    id: number
    league_id: number
    name: string
    position: Position
    price: number
    club_id: number
    club_name: string
    club_color: string
    club_logo: string | null
    sportnet_id: string | null
    slug: string | null
    appearances: number
    minutes: number
    goals: number
    yellow_cards: number
    second_yellow_cards: number
    red_cards: number
    fantasy_points: number
  }>(sql`
    SELECT p.id, p.name, p.position, p.price, p.sportnet_id, p.slug, p.appearances, p.minutes,
      p.goals, p.yellow_cards, p.second_yellow_cards, p.red_cards,
      c.id AS club_id, c.league_id, c.name AS club_name, c.color AS club_color, c.logo_url AS club_logo,
      COALESCE((SELECT SUM(s.points) FROM player_stats s WHERE s.player_id = p.id), 0)::int AS fantasy_points
    FROM players p
    JOIN clubs c ON c.id = p.club_id
    WHERE p.id = ${id}
  `)
  const r = result.rows[0]
  if (!r) return null
  return {
    id: r.id,
    leagueId: r.league_id,
    name: r.name,
    position: r.position,
    price: r.price,
    clubId: r.club_id,
    clubName: r.club_name,
    clubColor: r.club_color,
    clubLogo: r.club_logo,
    sportnetId: r.sportnet_id,
    slug: r.slug,
    appearances: r.appearances,
    minutes: r.minutes,
    goals: r.goals,
    yellowCards: r.yellow_cards,
    secondYellowCards: r.second_yellow_cards,
    redCards: r.red_cards,
    fantasyPoints: r.fantasy_points,
  }
}

export function formatKickoff(date: Date) {
  return new Intl.DateTimeFormat('sk-SK', {
    weekday: 'short',
    day: 'numeric',
    month: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Europe/Bratislava',
  }).format(date)
}

export function formatDeadline(date: Date) {
  return new Intl.DateTimeFormat('sk-SK', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
    timeZone: 'Europe/Bratislava',
  }).format(date)
}
