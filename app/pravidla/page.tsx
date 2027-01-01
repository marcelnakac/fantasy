import { SCORING_RULES } from '@/lib/game'

export const metadata = { title: 'Pravidlá · Fantasy liga' }

const SQUAD_RULES = [
  'Káder má 15 hráčov: 2 brankári, 5 obrancov, 5 záložníkov a 3 útočníci.',
  'Rozpočet na celý káder je 100 M€.',
  'Z jedného klubu môžeš mať najviac 3 hráčov.',
  'Do každého kola nasadíš 11 hráčov: 1 brankár, 3–5 obrancov, 2–5 záložníkov a 1–3 útočníci.',
  'Kapitán získava dvojnásobok bodov.',
  'Zmeny v kádri a zostave môžeš robiť do uzávierky kola. Po uzávierke sa zostava zamkne.',
]

export default function RulesPage() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="text-3xl font-semibold tracking-tight">Pravidlá hry</h1>
      <section aria-labelledby="squad" className="mt-8">
        <h2 id="squad" className="text-xl font-semibold">Zostavenie tímu</h2>
        <ul className="mt-3 flex flex-col gap-2">
          {SQUAD_RULES.map((rule) => (
            <li key={rule} className="rounded-lg border bg-card px-4 py-3 leading-relaxed">
              {rule}
            </li>
          ))}
        </ul>
      </section>
      <section aria-labelledby="scoring" className="mt-10">
        <h2 id="scoring" className="text-xl font-semibold">Bodovanie</h2>
        <div className="mt-3 overflow-hidden rounded-xl border bg-card">
          <table className="w-full text-sm">
            <tbody className="divide-y">
              {SCORING_RULES.map((r) => (
                <tr key={r.label}>
                  <th scope="row" className="px-4 py-3 text-left font-normal">{r.label}</th>
                  <td className="px-4 py-3 text-right font-mono font-semibold">{r.points}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </main>
  )
}
