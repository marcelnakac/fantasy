'use server'

import { and, eq, inArray, sql } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { isAdminEmail } from '@/lib/admin'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import {
  fantasyTeams,
  gameweeks,
  leagues,
  picks,
  clubs,
  players,
  playerStats,
} from '@/lib/db/schema'
import {
  calculatePoints,
  validateSelection,
  type Position,
  type SquadSelection,
} from '@/lib/game'
import { getNextGameweek } from '@/lib/queries'
import { checkRateLimit } from '@/lib/rate-limit'

async function getUserId() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) throw new Error('Unauthorized')
  return session.user.id
}

async function getTeamForUser(userId: string, leagueId: number) {
  const [team] = await db
    .select()
    .from(fantasyTeams)
    .where(and(eq(fantasyTeams.userId, userId), eq(fantasyTeams.leagueId, leagueId)))
    .limit(1)
  return team ?? null
}

async function getLeagueBySlug(slug: string) {
  const [league] = await db.select().from(leagues).where(eq(leagues.slug, slug)).limit(1)
  return league ?? null
}

export type ActionState = { error?: string; success?: string } | null

export async function createTeam(
  _prev: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const userId = await getUserId()
  const limited = await checkRateLimit('create-team', userId, 10, 60 * 60)
  if (limited) return { error: limited }
  const name = String(formData.get('name') ?? '').trim()
  if (name.length < 3 || name.length > 30)
    return { error: 'Názov tímu musí mať 3 až 30 znakov.' }

  const league = await getLeagueBySlug(String(formData.get('league') ?? ''))
  if (!league) return { error: 'Neznáma súťaž.' }

  const existing = await getTeamForUser(userId, league.id)
  if (existing) redirect(`/liga/${league.slug}/tim`)

  await db
    .insert(fantasyTeams)
    .values({ userId, leagueId: league.id, name })
    .onConflictDoNothing()

  revalidatePath('/', 'layout')
  redirect(`/liga/${league.slug}/tim`)
}

export async function saveSelection(
  leagueSlug: string,
  selection: SquadSelection,
): Promise<ActionState> {
  const userId = await getUserId()
  const limited = await checkRateLimit('save-selection', userId, 30, 60)
  if (limited) return { error: limited }
  const league = await getLeagueBySlug(leagueSlug)
  if (!league) return { error: 'Neznáma súťaž.' }
  const team = await getTeamForUser(userId, league.id)
  if (!team) return { error: 'Najprv si vytvor tím.' }

  const gw = await getNextGameweek(league.id)
  if (!gw) return { error: 'Sezóna skončila, zmeny už nie sú možné.' }

  const ids = Array.from(new Set(selection.squad.map(Number))).filter(
    Number.isInteger,
  )
  const rows = ids.length
    ? await db
        .select({
          id: players.id,
          position: players.position,
          price: players.price,
          clubId: players.clubId,
        })
        .from(players)
        .innerJoin(clubs, eq(clubs.id, players.clubId))
        .where(and(inArray(players.id, ids), eq(clubs.leagueId, league.id)))
    : []
  if (rows.length !== ids.length) return { error: 'Výber obsahuje hráča z inej súťaže.' }

  const clean: SquadSelection = {
    squad: selection.squad.map(Number),
    starters: selection.starters.map(Number),
    captainId: selection.captainId === null ? null : Number(selection.captainId),
  }
  const error = validateSelection(clean, new Map(rows.map((r) => [r.id, r])))
  if (error) return { error }

  await db.transaction(async (tx) => {
    await tx
      .delete(picks)
      .where(and(eq(picks.teamId, team.id), eq(picks.gameweekId, gw.id)))
    await tx.insert(picks).values(
      clean.squad.map((playerId) => ({
        teamId: team.id,
        gameweekId: gw.id,
        playerId,
        isStarter: clean.starters.includes(playerId),
        isCaptain: clean.captainId === playerId,
      })),
    )
  })

  revalidatePath('/', 'layout')
  return { success: `Tím uložený pre ${gw.id}. kolo.` }
}

async function requireAdmin() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) throw new Error('Unauthorized')
  if (!isAdminEmail(session.user.email)) throw new Error('Forbidden')
}

function toInt(value: FormDataEntryValue | null, max: number) {
  const n = Number.parseInt(String(value ?? '0'), 10)
  if (!Number.isFinite(n) || n < 0) return 0
  return Math.min(n, max)
}

export async function saveClubStats(formData: FormData) {
  await requireAdmin()
  const gameweekId = toInt(formData.get('gameweekId'), 1000)
  const clubId = toInt(formData.get('clubId'), 100000)

  const [club] = await db.select().from(clubs).where(eq(clubs.id, clubId)).limit(1)
  if (!club) throw new Error('Neplatný klub')
  const [gw] = await db
    .select()
    .from(gameweeks)
    .where(and(eq(gameweeks.id, gameweekId), eq(gameweeks.leagueId, club.leagueId)))
    .limit(1)
  if (!gw) throw new Error('Neplatné kolo')

  const squad = await db
    .select({ id: players.id, position: players.position })
    .from(players)
    .where(eq(players.clubId, clubId))

  const values = squad.map((p) => {
    const stats = {
      minutes: toInt(formData.get(`minutes_${p.id}`), 120),
      goals: toInt(formData.get(`goals_${p.id}`), 10),
      assists: toInt(formData.get(`assists_${p.id}`), 10),
      cleanSheet: formData.get(`cs_${p.id}`) === 'on',
      yellow: toInt(formData.get(`yellow_${p.id}`), 2),
      red: toInt(formData.get(`red_${p.id}`), 1),
    }
    return {
      playerId: p.id,
      gameweekId,
      ...stats,
      points: calculatePoints(p.position as Position, stats),
    }
  })

  if (values.length) {
    await db
      .insert(playerStats)
      .values(values)
      .onConflictDoUpdate({
        target: [playerStats.playerId, playerStats.gameweekId],
        set: {
          minutes: sql`excluded.minutes`,
          goals: sql`excluded.goals`,
          assists: sql`excluded.assists`,
          cleanSheet: sql`excluded.clean_sheet`,
          yellow: sql`excluded.yellow`,
          red: sql`excluded.red`,
          points: sql`excluded.points`,
        },
      })
  }

  revalidatePath('/', 'layout')
}

export async function setGameweekFinished(formData: FormData) {
  await requireAdmin()
  const gameweekId = toInt(formData.get('gameweekId'), 1000)
  const leagueId = toInt(formData.get('leagueId'), 1000)
  const finished = formData.get('finished') === 'true'
  await db
    .update(gameweeks)
    .set({ finished })
    .where(and(eq(gameweeks.id, gameweekId), eq(gameweeks.leagueId, leagueId)))
  revalidatePath('/', 'layout')
}
