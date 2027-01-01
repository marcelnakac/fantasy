import fs from 'node:fs'
import path from 'node:path'
import pg from 'pg'

const DATA = path.join(process.cwd(), 'scripts', 'data')
const fixtures = JSON.parse(fs.readFileSync(path.join(DATA, 'fixtures.json'), 'utf8'))
const scraped = JSON.parse(fs.readFileSync(path.join(DATA, 'players.json'), 'utf8'))

const SLUG_TO_SHORT = {
  'sk-dynamo-diviaky': 'DIV',
  'fk-predmier': 'PRE',
  'tj-sokol-zubrohlava': 'ZUB',
  'fc-34-liptovsky-mikulas-paludzka': 'FC34',
  'sk-zavazna-poruba': 'ZAP',
  'ofk-teplicka-nad-vahom': 'TEP',
  'tj-druzstevnik-liptovska-stiavnica': 'LST',
  'tj-druzstevnik-bela-dulice': 'BED',
  'tj-slovan-podvysoka': 'POD',
  'sk-cierne': 'CIE',
  'sk-tvrdosin': 'TVR',
  'sk-bela': 'BEL',
  'osk-renop-liptovska-tepla': 'REN',
  'oravan-oravska-jasenica': 'ORA',
}

const normalize = (s) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()

const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL })

async function main() {
  const { rows: clubRows } = await pool.query('SELECT id, name, short_name FROM clubs')
  const clubByName = new Map(clubRows.map((c) => [c.name, c.id]))
  const clubByShort = new Map(clubRows.map((c) => [c.short_name, c.id]))

  for (const f of fixtures) {
    const homeId = clubByName.get(f.homeName)
    const awayId = clubByName.get(f.awayName)
    if (!homeId || !awayId) throw new Error(`Unknown club in fixture: ${f.homeName} / ${f.awayName}`)
    await pool.query(
      `INSERT INTO fixtures (sportnet_id, round, kickoff, home_club_id, away_club_id, home_score, away_score, status, venue)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
       ON CONFLICT (sportnet_id) DO UPDATE SET
         round = EXCLUDED.round, kickoff = EXCLUDED.kickoff,
         home_club_id = EXCLUDED.home_club_id, away_club_id = EXCLUDED.away_club_id,
         home_score = EXCLUDED.home_score, away_score = EXCLUDED.away_score,
         status = EXCLUDED.status, venue = EXCLUDED.venue`,
      [f.sportnetId, f.round, f.kickoff, homeId, awayId, f.homeScore, f.awayScore, f.status, f.venue],
    )
  }
  console.log(`Imported ${fixtures.length} fixtures`)

  const { rows: playerRows } = await pool.query('SELECT id, club_id, name FROM players')
  const playerIndex = new Map(playerRows.map((p) => [`${p.club_id}:${normalize(p.name)}`, p.id]))

  let matched = 0
  const unmatched = []
  for (const s of scraped) {
    const clubId = clubByShort.get(SLUG_TO_SHORT[s.clubSlug])
    const playerId = playerIndex.get(`${clubId}:${normalize(s.name)}`)
    if (!playerId) {
      unmatched.push(`${s.clubSlug}: ${s.name}`)
      continue
    }
    await pool.query(
      `UPDATE players SET sportnet_id = $2, slug = $3, appearances = $4, minutes = $5, goals = $6,
         yellow_cards = $7, second_yellow_cards = $8, red_cards = $9 WHERE id = $1`,
      [playerId, s.sportnetId, s.slug, s.appearances, s.minutes, s.goals, s.yellowCards, s.secondYellowCards, s.redCards],
    )
    matched++
  }
  console.log(`Updated ${matched} players; ${unmatched.length} scraped players not in squad`)
  const { rows: missing } = await pool.query(
    'SELECT c.short_name, p.name FROM players p JOIN clubs c ON c.id = p.club_id WHERE p.sportnet_id IS NULL ORDER BY c.short_name',
  )
  console.log(`Squad players without Futbalnet stats: ${missing.length}`)
  console.log(missing.map((m) => `${m.short_name}: ${m.name}`).join('\n'))
}

main()
  .catch((err) => {
    console.error(err)
    process.exitCode = 1
  })
  .finally(() => pool.end())
