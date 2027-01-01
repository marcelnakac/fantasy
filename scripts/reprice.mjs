import pg from 'pg'
import { priceFromScore, scoreOf } from './pricing.mjs'

const client = new pg.Client({ connectionString: process.env.DATABASE_URL_UNPOOLED || process.env.DATABASE_URL })
await client.connect()

const { rows } = await client.query(`
  SELECT p.id, c.league_id, p.minutes, COALESCE(SUM(s.points), 0)::int AS points
  FROM players p
  JOIN clubs c ON c.id = p.club_id
  LEFT JOIN player_stats s ON s.player_id = p.id
  GROUP BY p.id, c.league_id`)

const scored = rows.map((r) => ({ id: r.id, leagueId: r.league_id, score: scoreOf(r.points, r.minutes) }))
const topByLeague = new Map()
for (const p of scored) topByLeague.set(p.leagueId, Math.max(topByLeague.get(p.leagueId) ?? 0, p.score))

const prices = scored.map((p) => priceFromScore(p.score, topByLeague.get(p.leagueId)))

// Manual overrides (player id -> price in tenths of a million).
const OVERRIDES = [{ name: 'Marcel Nákačka', club: 'ŠK Tvrdošín', price: 73 }]
for (const o of OVERRIDES) {
  const { rows: found } = await client.query(
    `SELECT p.id FROM players p JOIN clubs c ON c.id = p.club_id WHERE p.name = $1 AND c.name = $2`,
    [o.name, o.club],
  )
  for (const f of found) prices[scored.findIndex((p) => p.id === f.id)] = o.price
}
await client.query(
  `UPDATE players SET price = v.price FROM unnest($1::int[], $2::int[]) AS v(id, price) WHERE players.id = v.id`,
  [scored.map((p) => p.id), prices],
)

const { rows: summary } = await client.query(
  `SELECT c.league_id, MIN(p.price) AS min, MAX(p.price) AS max, ROUND(AVG(p.price)) AS avg, COUNT(DISTINCT p.price)::int AS distinct_prices
   FROM players p JOIN clubs c ON c.id = p.club_id GROUP BY c.league_id ORDER BY c.league_id`,
)
console.table(summary)
await client.end()
