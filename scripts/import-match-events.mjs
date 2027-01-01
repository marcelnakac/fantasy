import fs from 'node:fs'
import path from 'node:path'
import pg from 'pg'

const matches = JSON.parse(
  fs.readFileSync(path.join(process.cwd(), 'scripts', 'data', 'match-stats.json'), 'utf8'),
)
const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL })

const { rows: fixtureRows } = await pool.query(
  'select id, sportnet_id, home_club_id, away_club_id from fixtures',
)
const fixtureBySportnet = new Map(fixtureRows.map((f) => [f.sportnet_id, f]))
const { rows: playerRows } = await pool.query(
  'select id, sportnet_id from players where sportnet_id is not null',
)
const playerBySportnet = new Map(playerRows.map((p) => [p.sportnet_id, p.id]))

const rows = []
let missingFixtures = 0
for (const m of matches) {
  const fixture = fixtureBySportnet.get(m.sportnetId)
  if (!fixture) {
    missingFixtures++
    continue
  }
  for (const e of m.events) {
    const clubId =
      e.teamId === m.homeTeamId
        ? fixture.home_club_id
        : e.teamId === m.awayTeamId
          ? fixture.away_club_id
          : null
    rows.push([
      fixture.id,
      e.seq,
      e.minute,
      e.eventType,
      e.detail,
      clubId,
      e.playerName,
      e.playerId ? (playerBySportnet.get(e.playerId) ?? null) : null,
      e.relatedName,
      e.reason,
    ])
  }
}

const client = await pool.connect()
try {
  await client.query('begin')
  await client.query('delete from match_events')
  for (let i = 0; i < rows.length; i += 500) {
    const chunk = rows.slice(i, i + 500)
    const params = chunk.flat()
    const values = chunk
      .map((_, j) => `(${Array.from({ length: 10 }, (_, k) => `$${j * 10 + k + 1}`).join(',')})`)
      .join(',')
    await client.query(
      `insert into match_events (fixture_id, seq, minute, event_type, detail, club_id, player_name, player_id, related_name, reason) values ${values}`,
      params,
    )
  }
  await client.query('create index if not exists match_events_fixture_idx on match_events (fixture_id)')
  await client.query('commit')
  console.log(`Imported ${rows.length} events from ${matches.length - missingFixtures} matches (missing fixtures: ${missingFixtures})`)
} catch (err) {
  await client.query('rollback')
  throw err
} finally {
  client.release()
  await pool.end()
}
