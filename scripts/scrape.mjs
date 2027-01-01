import fs from 'node:fs'
import path from 'node:path'

const OUT = path.join(process.cwd(), 'scripts', 'data')
const SEASON = '2026/2027'
const COMPETITION_ID = '6a193c2644ff24612e37f321'
const UA = { 'user-agent': 'Mozilla/5.0' }

const CLUB_SLUGS = [
  'sk-dynamo-diviaky',
  'fk-predmier',
  'tj-sokol-zubrohlava',
  'fc-34-liptovsky-mikulas-paludzka',
  'sk-zavazna-poruba',
  'ofk-teplicka-nad-vahom',
  'tj-druzstevnik-liptovska-stiavnica',
  'tj-druzstevnik-bela-dulice',
  'tj-slovan-podvysoka',
  'sk-cierne',
  'sk-tvrdosin',
  'sk-bela',
  'osk-renop-liptovska-tepla',
  'oravan-oravska-jasenica',
]

async function getText(url) {
  for (let attempt = 0; attempt < 4; attempt++) {
    const res = await fetch(url, { headers: UA })
    if (res.ok) return res.text()
    await new Promise((r) => setTimeout(r, 500 * (attempt + 1)))
  }
  throw new Error(`Failed to fetch ${url}`)
}

async function pool(items, size, worker) {
  const results = new Array(items.length)
  let next = 0
  await Promise.all(
    Array.from({ length: size }, async () => {
      while (next < items.length) {
        const i = next++
        results[i] = await worker(items[i], i)
      }
    }),
  )
  return results
}

async function scrapeFixtures() {
  const all = []
  let offset = 0
  while (offset !== null) {
    const url = `https://sutaze.api.sportnet.online/api/v2/public/SsFZ/competitions/${COMPETITION_ID}/matches?limit=100&offset=${offset}`
    const json = JSON.parse(await getText(url))
    all.push(...json.matches)
    offset = json.nextOffset ?? null
  }
  const unique = new Map(all.map((m) => [m._id, m]))
  return [...unique.values()]
    .filter((m) => m.competitionPart?.name.includes('Sever') && m.season?.name === SEASON)
    .map((m) => {
      const home = m.teams.find((t) => t.additionalProperties?.homeaway === 'home')
      const away = m.teams.find((t) => t.additionalProperties?.homeaway === 'away')
      const played = m.closed === true
      const forfeited = m.__issfMatchStatus === 'KONTUMOVANY' && Array.isArray(m.contumationScore)
      const [homeScore, awayScore] = forfeited ? m.contumationScore : m.score
      return {
        sportnetId: m._id,
        round: Number(m.round.name),
        kickoff: m.startDate,
        homeName: home.name,
        awayName: away.name,
        homeScore: played ? homeScore : null,
        awayScore: played ? awayScore : null,
        status: m.__issfMatchStatus ?? null,
        venue: m.sportGround?.sportObjectName ?? null,
      }
    })
    .sort((a, b) => a.round - b.round || a.kickoff.localeCompare(b.kickoff))
}

function extractSeasonStats(html) {
  const text = html.replace(/\\"/g, '"')
  const marker = `{"seasonName":"${SEASON}",`
  const i = text.indexOf(marker)
  if (i === -1) return null
  const end = text.indexOf('}', i)
  return JSON.parse(text.slice(i, end + 1))
}

async function scrapePlayers() {
  const players = []
  for (const slug of CLUB_SLUGS) {
    const html = await getText(
      `https://sportnet.sme.sk/futbalnet/k/${slug}/tim/dospeli-m-a/statistika-hracov/`,
    )
    const links = new Map()
    for (const m of html.matchAll(/href="\/futbalnet\/clen\/([0-9a-f]+)\/([a-z0-9-]+)\/"/g)) {
      links.set(m[1], m[2])
    }
    const clubPlayers = await pool([...links], 5, async ([id, playerSlug]) => {
      const page = await getText(`https://sportnet.sme.sk/futbalnet/clen/${id}/${playerSlug}/`)
      const title = page.match(/<title>([^<|]+?)\s*\|/)?.[1]?.trim() ?? playerSlug
      const stats = extractSeasonStats(page)
      return {
        clubSlug: slug,
        sportnetId: id,
        slug: playerSlug,
        name: title,
        appearances: stats?.match_appearances ?? 0,
        minutes: stats?.minutes ?? 0,
        goals: stats?.goals ?? 0,
        yellowCards: stats?.yellow_cards ?? 0,
        secondYellowCards: stats?.yellow_cards_second ?? 0,
        redCards: stats?.red_cards ?? 0,
      }
    })
    console.log(slug, clubPlayers.length)
    players.push(...clubPlayers)
  }
  return players
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true })
  const fixtures = await scrapeFixtures()
  fs.writeFileSync(path.join(OUT, 'fixtures.json'), JSON.stringify(fixtures, null, 2))
  console.log('fixtures', fixtures.length)
  const players = await scrapePlayers()
  fs.writeFileSync(path.join(OUT, 'players.json'), JSON.stringify(players, null, 2))
  console.log('players', players.length)
}

main().catch((err) => {
  console.error(err)
  process.exitCode = 1
})
