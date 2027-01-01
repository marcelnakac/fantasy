import fs from 'node:fs'
import path from 'node:path'
import pg from 'pg'

const APPLY = process.argv.includes('--apply')
const DATA = path.join(process.cwd(), 'scripts', 'data')
const matches = JSON.parse(fs.readFileSync(path.join(DATA, 'match-stats.json'), 'utf8'))
const fixtures = JSON.parse(fs.readFileSync(path.join(DATA, 'fixtures.json'), 'utf8'))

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

const median = (arr) => {
  const s = [...arr].sort((a, b) => a - b)
  return s.length ? s[Math.floor(s.length / 2)] : 0
}

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL })

const { rows: players } = await pool.query(
  'select id, sportnet_id, position, price, name from players where sportnet_id is not null',
)
const bySportnet = new Map(players.map((p) => [p.sportnet_id, p]))

const stats = new Map()
const unmatched = new Set()
for (const m of matches) {
  for (const row of m.players) {
    const p = bySportnet.get(row.sportnetId)
    if (!p) {
      unmatched.add(row.name)
      continue
    }
    const entry = {
      playerId: p.id,
      gameweekId: m.round,
      minutes: row.minutes,
      goals: row.goals,
      assists: 0,
      cleanSheet: row.cleanSheet,
      yellow: row.yellow,
      red: row.red,
    }
    entry.points = calculatePoints(p.position, entry)
    const key = `${p.id}:${m.round}`
    const prev = stats.get(key)
    if (prev) {
      prev.minutes += entry.minutes
      prev.goals += entry.goals
      prev.yellow += entry.yellow
      prev.red += entry.red
      prev.points = calculatePoints(p.position, prev)
    } else stats.set(key, entry)
  }
}

const totals = new Map()
for (const s of stats.values()) {
  const t = totals.get(s.playerId) ?? { points: 0, apps: 0 }
  t.points += s.points
  t.apps += s.minutes > 0 ? 1 : 0
  totals.set(s.playerId, t)
}

const roundsPlayed = Math.max(...matches.map((m) => m.round))
const baseline = {}
for (const pos of ['GK', 'DEF', 'MID', 'FWD']) {
  baseline[pos] = median(
    players
      .filter((p) => p.position === pos && (totals.get(p.id)?.apps ?? 0) >= 3)
      .map((p) => totals.get(p.id).points / roundsPlayed),
  )
}

const priceUpdates = players.map((p) => {
  const t = totals.get(p.id)
  const perRound = (t?.points ?? 0) / roundsPlayed
  const confidence = Math.min(1, (t?.apps ?? 0) / 5)
  const raw = (perRound - baseline[p.position]) * 4 * confidence
  const delta = Math.round(Math.max(-8, Math.min(30, raw)))
  const price = Math.max(40, Math.min(110, p.price + delta))
  return { id: p.id, name: p.name, position: p.position, old: p.price, price, points: t?.points ?? 0 }
})

console.log('Baseline pts/round by position:', baseline)
console.log(`player_stats rows: ${stats.size}, unmatched names: ${unmatched.size}`)
console.log('Top 12 by new price:')
for (const u of [...priceUpdates].sort((a, b) => b.price - a.price).slice(0, 12)) {
  console.log(`  ${u.name} (${u.position}) ${u.old} -> ${u.price}  pts=${u.points}`)
}
console.log('Biggest drops:')
for (const u of [...priceUpdates].sort((a, b) => a.price - a.old - (b.price - b.old)).slice(0, 5)) {
  console.log(`  ${u.name} (${u.position}) ${u.old} -> ${u.price}  pts=${u.points}`)
}

if (!APPLY) {
  await pool.end()
  process.exit(0)
}

const client = await pool.connect()
try {
  await client.query('begin')
  await client.query('delete from player_stats')

  const list = [...stats.values()]
  for (let i = 0; i < list.length; i += 500) {
    const chunk = list.slice(i, i + 500)
    const values = []
    const params = []
    chunk.forEach((s, j) => {
      const o = j * 9
      values.push(`($${o + 1},$${o + 2},$${o + 3},$${o + 4},$${o + 5},$${o + 6},$${o + 7},$${o + 8},$${o + 9})`)
      params.push(s.playerId, s.gameweekId, s.minutes, s.goals, s.assists, s.cleanSheet, s.yellow, s.red, s.points)
    })
    await client.query(
      `insert into player_stats (player_id, gameweek_id, minutes, goals, assists, clean_sheet, yellow, red, points) values ${values.join(',')}`,
      params,
    )
  }

  for (const u of priceUpdates) {
    if (u.price !== u.old) await client.query('update players set price=$1 where id=$2', [u.price, u.id])
  }

  const rounds = new Map()
  for (const f of fixtures) {
    const r = rounds.get(f.round) ?? { first: f.kickoff, unplayed: 0 }
    if (f.kickoff < r.first) r.first = f.kickoff
    if (f.homeScore === null) r.unplayed++
    rounds.set(f.round, r)
  }
  for (const [round, r] of rounds) {
    const deadline = new Date(new Date(r.first).getTime() - 60 * 60 * 1000)
    const finished = round <= roundsPlayed
    await client.query('update gameweeks set deadline=$1, finished=$2 where id=$3', [deadline, finished, round])
  }
  await client.query('commit')
  console.log('Applied.')
} catch (err) {
  await client.query('rollback')
  throw err
} finally {
  client.release()
  await pool.end()
}
