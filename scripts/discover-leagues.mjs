// Usage: node scripts/discover-leagues.mjs
// Lists adult men's competitions (levels 3-8) of every federation for the current season
// into scripts/data/discovered.json so they can be added to leagues.mjs.
import fs from 'node:fs'
import path from 'node:path'
import { FEDERATIONS, SEASON } from './leagues.mjs'

const UA = { 'user-agent': 'Mozilla/5.0' }
const API = 'https://sutaze.api.sportnet.online/api/v2/public'

async function getJson(url) {
  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const res = await fetch(url, { headers: UA })
      if (res.ok) return await res.json()
      if (res.status === 404) return null
    } catch {}
    await new Promise((r) => setTimeout(r, 600 * (attempt + 1)))
  }
  return null
}

async function listCompetitions(appSpace) {
  const all = []
  let offset = 0
  while (offset !== null) {
    const json = await getJson(`${API}/${appSpace}/competitions?limit=100&offset=${offset}`)
    if (!json) break
    all.push(...json.competitions)
    offset = json.nextOffset ?? null
  }
  return [...new Map(all.map((c) => [c._id, c])).values()]
}

const found = []
for (const appSpace of Object.keys(FEDERATIONS)) {
  const competitions = (await listCompetitions(appSpace)).filter((c) => c.season?.name === SEASON)
  console.log(`[${appSpace}] competitions in ${SEASON}: ${competitions.length}`)
  const details = await Promise.all(
    competitions.map(async (c) => ({ c, detail: await getJson(`${API}/${appSpace}/competitions/${c._id}`) })),
  )
  for (const { c, detail } of details) {
    if (!detail) continue
    for (const part of detail.parts ?? []) {
      if (part.rules?.category !== 'ADULTS' || part.rules?.gender !== 'M') continue
      if (![3, 4, 5, 6, 7, 8].includes(detail.level)) continue
      found.push({
        federation: appSpace,
        level: detail.level,
        competitionName: detail.name,
        partName: part.name,
        competitionId: c._id,
        partId: part._id,
        rounds: part.rounds?.length ?? 0,
      })
    }
  }
}

found.sort((a, b) => a.federation.localeCompare(b.federation) || a.level - b.level || a.partName.localeCompare(b.partName))
fs.mkdirSync(path.join(process.cwd(), 'scripts', 'data'), { recursive: true })
fs.writeFileSync(path.join(process.cwd(), 'scripts', 'data', 'discovered.json'), JSON.stringify(found, null, 1))
for (const f of found) console.log(`${f.federation}\tL${f.level}\t${f.partName}\t${f.competitionId}\t${f.partId}\trounds=${f.rounds}`)
