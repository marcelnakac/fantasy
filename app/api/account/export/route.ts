import { NextResponse } from 'next/server'
import { pool } from '@/lib/db'
import { getSession } from '@/lib/queries'

export const dynamic = 'force-dynamic'

export async function GET() {
  const session = await getSession()
  if (!session?.user) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  const userId = session.user.id

  const [account, teams, groups] = await Promise.all([
    pool.query(
      `SELECT id, name, email, "emailVerified", "createdAt", "updatedAt",
              "termsAcceptedAt", "termsVersion", "ageConfirmedAt"
       FROM "user" WHERE id = $1`,
      [userId],
    ),
    pool.query(`SELECT * FROM fantasy_teams WHERE "userId" = $1`, [userId]),
    pool.query(`SELECT * FROM groups WHERE owner_user_id = $1`, [userId]),
  ])

  const body = JSON.stringify(
    {
      exportedAt: new Date().toISOString(),
      account: account.rows[0] ?? null,
      fantasyTeams: teams.rows,
      ownedGroups: groups.rows,
    },
    null,
    2,
  )

  return new NextResponse(body, {
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Content-Disposition': 'attachment; filename="moje-udaje.json"',
      'Cache-Control': 'no-store',
    },
  })
}
