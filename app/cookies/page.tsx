import type { Metadata } from 'next'
import Link from 'next/link'
import { LegalPage } from '@/components/legal-page'
import { LEGAL } from '@/lib/legal'

export const metadata: Metadata = {
  title: 'Cookies | Fantasy liga',
  description: 'Informácie o súboroch cookies používaných na stránke Fantasy liga.',
}

export default function CookiesPage() {
  return (
    <LegalPage
      title="Cookies"
      intro="Cookies sú malé textové súbory ukladané vo tvojom prehliadači. Táto stránka používa iba cookies, ktoré sú nevyhnutné na jej fungovanie."
    >
      <section>
        <h2>Aké cookies používame</h2>
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full min-w-[30rem] text-left text-sm">
            <thead className="bg-muted/60">
              <tr>
                <th className="p-3 font-medium">Cookie</th>
                <th className="p-3 font-medium">Účel</th>
                <th className="p-3 font-medium">Platnosť</th>
                <th className="p-3 font-medium">Typ</th>
              </tr>
            </thead>
            <tbody className="[&_td]:p-3 [&_td]:align-top [&_tr]:border-t">
              <tr>
                <td>
                  <code>better-auth.session_token</code>
                </td>
                <td>Udržanie prihlásenia po prihlásení do účtu</td>
                <td>Najviac 7 dní</td>
                <td>Nevyhnutná</td>
              </tr>
              <tr>
                <td>
                  <code>better-auth.session_data</code>
                </td>
                <td>Skrátená verzia údajov relácie pre rýchlejšie overenie</td>
                <td>Krátkodobá</td>
                <td>Nevyhnutná</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p>
          Nevyhnutné cookies sa podľa zákona č. 452/2021 Z. z. o elektronických komunikáciách
          ukladajú bez súhlasu, preto cookie lištu nezobrazujeme. Nepoužívame marketingové,
          reklamné ani sledovacie cookies tretích strán.
        </p>
      </section>

      <section>
        <h2>Štatistiky návštevnosti</h2>
        <p>
          Na produkčnej verzii používame Vercel Web Analytics, ktoré meria návštevnosť bez ukladania
          cookies a bez sledovania jednotlivých používateľov naprieč stránkami. Podrobnosti nájdeš v{' '}
          <Link href="/ochrana-osobnych-udajov">zásadách ochrany osobných údajov</Link>.
        </p>
      </section>

      <section>
        <h2>Ako cookies spravovať</h2>
        <p>
          Cookies môžeš kedykoľvek zmazať alebo zablokovať v nastavení prehliadača. Po zablokovaní
          nevyhnutných cookies sa nebudeš môcť prihlásiť. Ak by sme v budúcnosti pridali nepovinné
          cookies, požiadame ťa o súhlas pred ich použitím. Otázky: {LEGAL.contactEmail}.
        </p>
      </section>
    </LegalPage>
  )
}
