import { PlayersTable } from '@/components/players-table'
import { getLeague, getMarketPlayers } from '@/lib/queries'

export default async function PlayersPage({ params }: { params: Promise<{ liga: string }> }) {
  const { liga } = await params
  const league = await getLeague(liga)
  const players = await getMarketPlayers(league.id)
  return (
    <main className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="text-3xl font-semibold tracking-tight">Hráči</h1>
      <p className="mt-1 text-muted-foreground">
        {players.length} hráčov z {new Set(players.map((p) => p.clubId)).size} klubov ({league.name}, {league.groupName}). Ceny a body sa aktualizujú po každom kole.
      </p>
      <PlayersTable leagueSlug={liga} players={players} />
    </main>
  )
}
