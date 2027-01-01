'use server'

import { randomInt } from 'node:crypto'
import { and, eq, sql } from 'drizzle-orm'
import { revalidatePath } from 'next/cache'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { auth } from '@/lib/auth'
import { db } from '@/lib/db'
import { fantasyTeams, groupMembers, groups, leagues } from '@/lib/db/schema'
import { checkRateLimit } from '@/lib/rate-limit'
import type { ActionState } from '@/app/actions/team'

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
const CODE_LENGTH = 6
const MAX_GROUPS_PER_OWNER = 10
const MAX_MEMBERS = 50

function generateCode() {
  let code = ''
  for (let i = 0; i < CODE_LENGTH; i++) code += CODE_ALPHABET[randomInt(CODE_ALPHABET.length)]
  return code
}

function normalizeCode(raw: string) {
  return raw.toUpperCase().replace(/[^A-Z0-9]/g, '')
}

async function requireUserId() {
  const session = await auth.api.getSession({ headers: await headers() })
  if (!session?.user) redirect('/sign-in')
  return session.user.id
}

async function getLeagueBySlug(slug: string) {
  const [league] = await db.select().from(leagues).where(eq(leagues.slug, slug)).limit(1)
  return league ?? null
}

async function getTeam(userId: string, leagueId: number) {
  const [team] = await db
    .select()
    .from(fantasyTeams)
    .where(and(eq(fantasyTeams.userId, userId), eq(fantasyTeams.leagueId, leagueId)))
    .limit(1)
  return team ?? null
}

export async function createGroup(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const userId = await requireUserId()
  const limited = await checkRateLimit('create-group', userId, 10, 60 * 60)
  if (limited) return { error: limited }
  const name = String(formData.get('name') ?? '').trim()
  if (name.length < 3 || name.length > 30) return { error: 'Názov skupiny musí mať 3 až 30 znakov.' }

  const league = await getLeagueBySlug(String(formData.get('league') ?? ''))
  if (!league) return { error: 'Neznáma súťaž.' }
  const team = await getTeam(userId, league.id)
  if (!team) return { error: 'Najprv si vytvor tím v tejto súťaži.' }

  const [{ count }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(groups)
    .where(and(eq(groups.ownerUserId, userId), eq(groups.leagueId, league.id)))
  if (count >= MAX_GROUPS_PER_OWNER) {
    return { error: `V jednej súťaži môžeš vytvoriť najviac ${MAX_GROUPS_PER_OWNER} skupín.` }
  }

  let groupId: number | null = null
  for (let attempt = 0; attempt < 5 && groupId === null; attempt++) {
    const [row] = await db
      .insert(groups)
      .values({ leagueId: league.id, ownerUserId: userId, name, code: generateCode() })
      .onConflictDoNothing({ target: groups.code })
      .returning({ id: groups.id })
    groupId = row?.id ?? null
  }
  if (groupId === null) return { error: 'Skupinu sa nepodarilo vytvoriť, skús to znova.' }

  await db.insert(groupMembers).values({ groupId, teamId: team.id }).onConflictDoNothing()

  revalidatePath('/', 'layout')
  redirect(`/liga/${league.slug}/skupiny/${groupId}`)
}

export async function joinGroup(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const userId = await requireUserId()
  const limited = await checkRateLimit('join-group', userId, 15, 10 * 60)
  if (limited) return { error: limited }
  const code = normalizeCode(String(formData.get('code') ?? ''))
  if (code.length !== CODE_LENGTH) return { error: 'Kód musí mať 6 znakov.' }

  const league = await getLeagueBySlug(String(formData.get('league') ?? ''))
  if (!league) return { error: 'Neznáma súťaž.' }

  const [group] = await db
    .select()
    .from(groups)
    .where(and(eq(groups.code, code), eq(groups.leagueId, league.id)))
    .limit(1)
  if (!group) return { error: 'Skupina s týmto kódom v tejto súťaži neexistuje.' }

  const team = await getTeam(userId, league.id)
  if (!team) return { error: 'Najprv si vytvor tím v tejto súťaži.' }

  const [{ count }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(groupMembers)
    .where(eq(groupMembers.groupId, group.id))
  if (count >= MAX_MEMBERS) return { error: 'Skupina je plná.' }

  await db.insert(groupMembers).values({ groupId: group.id, teamId: team.id }).onConflictDoNothing()

  revalidatePath('/', 'layout')
  redirect(`/liga/${league.slug}/skupiny/${group.id}`)
}

export async function leaveGroup(groupId: number, leagueSlug: string) {
  const userId = await requireUserId()
  const league = await getLeagueBySlug(leagueSlug)
  if (!league) return
  const team = await getTeam(userId, league.id)
  if (!team) return

  const [group] = await db.select().from(groups).where(eq(groups.id, groupId)).limit(1)
  if (!group || group.leagueId !== league.id) return
  // Owner cannot leave their own group; they delete it instead.
  if (group.ownerUserId === userId) return

  await db
    .delete(groupMembers)
    .where(and(eq(groupMembers.groupId, groupId), eq(groupMembers.teamId, team.id)))

  revalidatePath('/', 'layout')
  redirect(`/liga/${league.slug}/skupiny`)
}

export async function deleteGroup(groupId: number, leagueSlug: string) {
  const userId = await requireUserId()
  const league = await getLeagueBySlug(leagueSlug)
  if (!league) return

  const deleted = await db
    .delete(groups)
    .where(and(eq(groups.id, groupId), eq(groups.leagueId, league.id), eq(groups.ownerUserId, userId)))
    .returning({ id: groups.id })
  if (deleted.length === 0) return

  revalidatePath('/', 'layout')
  redirect(`/liga/${league.slug}/skupiny`)
}

export async function regenerateGroupCode(groupId: number, leagueSlug: string) {
  const userId = await requireUserId()
  if (await checkRateLimit('regenerate-code', userId, 20, 60 * 60)) return
  const league = await getLeagueBySlug(leagueSlug)
  if (!league) return

  for (let attempt = 0; attempt < 5; attempt++) {
    const updated = await db
      .update(groups)
      .set({ code: generateCode() })
      .where(and(eq(groups.id, groupId), eq(groups.leagueId, league.id), eq(groups.ownerUserId, userId)))
      .returning({ id: groups.id })
      .catch(() => [])
    if (updated.length > 0) break
  }

  revalidatePath(`/liga/${league.slug}/skupiny/${groupId}`)
}
