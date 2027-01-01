import type { Metadata } from 'next'
import Link from 'next/link'
import { LegalPage, OperatorBlock } from '@/components/legal-page'
import { LEGAL } from '@/lib/legal'

export const metadata: Metadata = {
  title: 'Ochrana osobných údajov | Fantasy liga',
  description: 'Informácie o spracúvaní osobných údajov podľa GDPR (články 13 a 14).',
}

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Ochrana osobných údajov"
      intro="Tieto informácie plnia povinnosť podľa článkov 13 a 14 nariadenia (EÚ) 2016/679 (GDPR) a zákona č. 18/2018 Z. z. o ochrane osobných údajov."
    >
      <section>
        <h2>1. Prevádzkovateľ</h2>
        <OperatorBlock />
        <p>
          Ak máš otázku k osobným údajom alebo chceš uplatniť svoje práva, napíš na {LEGAL.contactEmail}.
        </p>
      </section>

      <section>
        <h2>2. Aké údaje spracúvame a prečo</h2>
        <div className="overflow-x-auto rounded-lg border">
          <table className="w-full min-w-[34rem] text-left text-sm">
            <thead className="bg-muted/60">
              <tr>
                <th className="p-3 font-medium">Účel</th>
                <th className="p-3 font-medium">Údaje</th>
                <th className="p-3 font-medium">Právny základ</th>
                <th className="p-3 font-medium">Doba uchovávania</th>
              </tr>
            </thead>
            <tbody className="[&_td]:p-3 [&_td]:align-top [&_tr]:border-t">
              <tr>
                <td>Vytvorenie a správa účtu, prihlásenie</td>
                <td>Prezývka, e-mail, hash hesla, identifikátor účtu</td>
                <td>Plnenie zmluvy (čl. 6 ods. 1 písm. b)</td>
                <td>Do zrušenia účtu</td>
              </tr>
              <tr>
                <td>Overenie plnoletosti a súhlasu s podmienkami</td>
                <td>
                  Čas potvrdenia plnoletosti, čas a verzia odsúhlasených podmienok. Dátum narodenia sa
                  len overí a neukladá sa.
                </td>
                <td>Oprávnený záujem a plnenie právnych povinností (čl. 6 ods. 1 písm. c, f)</td>
                <td>Do zrušenia účtu</td>
              </tr>
              <tr>
                <td>Poskytovanie hry</td>
                <td>Zostavy tímov, názvy tímov a skupín, kapitán, výsledky a body</td>
                <td>Plnenie zmluvy (čl. 6 ods. 1 písm. b)</td>
                <td>Do zrušenia účtu</td>
              </tr>
              <tr>
                <td>Bezpečnosť a ochrana pred zneužitím</td>
                <td>
                  IP adresa, údaje o relácii (prehliadač/zariadenie), počítadlá pokusov o prihlásenie a
                  registráciu
                </td>
                <td>Oprávnený záujem (čl. 6 ods. 1 písm. f)</td>
                <td>Relácie najviac 7 dní, počítadlá niekoľko minút až hodín</td>
              </tr>
              <tr>
                <td>Zobrazenie údajov o súťažiach</td>
                <td>
                  Meno hráča v skrátenej podobe (iniciála a priezvisko), klub, pozícia, štatistiky a
                  udalosti v zápasoch z verejných zdrojov
                </td>
                <td>Oprávnený záujem (čl. 6 ods. 1 písm. f) – informovanie o amatérskych súťažiach</td>
                <td>Počas existencie súťaže/sezóny, alebo do uplatnenia námietky</td>
              </tr>
              <tr>
                <td>Merania návštevnosti (len v produkcii)</td>
                <td>Anonymizované štatistiky návštevnosti bez cookies (Vercel Web Analytics)</td>
                <td>Oprávnený záujem (čl. 6 ods. 1 písm. f)</td>
                <td>Podľa nastavení poskytovateľa</td>
              </tr>
              <tr>
                <td>Vybavovanie žiadostí a nárokov</td>
                <td>E-mail a obsah komunikácie</td>
                <td>Plnenie právnych povinností, oprávnený záujem</td>
                <td>Po dobu nevyhnutnú na vybavenie a premlčaciu lehotu</td>
              </tr>
            </tbody>
          </table>
        </div>
        <p>
          Poskytnutie údajov potrebných na účet je dobrovoľné, ale bez nich nemôžeme účet vytvoriť.
          Nespracúvame osobitné kategórie údajov a nerobíme automatizované rozhodovanie ani profilovanie
          s právnymi účinkami.
        </p>
      </section>

      <section>
        <h2>3. Údaje o hráčoch z verejných zdrojov</h2>
        <p>
          Údaje o hráčoch (meno, klub, štatistiky zápasov) nezískavame priamo od nich, ale z verejne
          dostupných výsledkových zdrojov amatérskych súťaží. Zobrazujeme len skrátené meno (napr. „J.
          Novák“) a športové údaje, nie adresy, kontakty, dátumy narodenia ani fotografie. Ak sa ťa
          týka a nesúhlasíš so zobrazením, máš právo namietať alebo požiadať o vymazanie – napíš na{' '}
          {LEGAL.contactEmail} a údaje odstránime.
        </p>
      </section>

      <section>
        <h2>4. Príjemcovia a prenosy údajov</h2>
        <p>Údaje môžu spracúvať iba naši poskytovatelia služieb (sprostredkovatelia) na základe zmluvy:</p>
        <ul>
          <li>Vercel Inc. – hosting a doručovanie aplikácie, anonymizované štatistiky návštevnosti;</li>
          <li>Neon, Inc. – databázové služby (úložisko údajov účtov a hry).</li>
        </ul>
        <p>
          Títo poskytovatelia môžu údaje spracúvať aj mimo EÚ/EHP (najmä v USA). Prenos je založený na
          rozhodnutí Komisie o primeranosti (EU–US Data Privacy Framework) alebo na štandardných
          zmluvných doložkách. Údaje nepredávame a nepoužívame na reklamu.
        </p>
      </section>

      <section>
        <h2>5. Tvoje práva</h2>
        <ul>
          <li>právo na prístup k údajom a ich kópiu (tvoje údaje si môžeš stiahnuť na stránke <Link href="/ucet">Môj účet</Link>);</li>
          <li>právo na opravu nesprávnych údajov;</li>
          <li>právo na vymazanie („právo byť zabudnutý“) – účet môžeš zrušiť na <Link href="/ucet">Môj účet</Link>;</li>
          <li>právo na obmedzenie spracúvania;</li>
          <li>právo na prenosnosť údajov (export vo formáte JSON);</li>
          <li>právo namietať proti spracúvaniu založenému na oprávnenom záujme;</li>
          <li>právo kedykoľvek odvolať súhlas, ak je spracúvanie založené na súhlase.</li>
        </ul>
        <p>
          Žiadosť vybavíme bez zbytočného odkladu, najneskôr do jedného mesiaca. Máš tiež právo
          podať sťažnosť dozornému orgánu: {LEGAL.dpa.name}, {LEGAL.dpa.address},{' '}
          <a href={LEGAL.dpa.web} target="_blank" rel="noreferrer">
            {LEGAL.dpa.web.replace('https://', '')}
          </a>
          .
        </p>
      </section>

      <section>
        <h2>6. Deti</h2>
        <p>
          Služba je určená výlučne osobám starším ako {LEGAL.minAge} rokov. Vedome nezhromažďujeme
          údaje o maloletých. Ak sa dozvieme, že účet vytvorila mladšia osoba, účet a údaje vymažeme.
        </p>
      </section>

      <section>
        <h2>7. Zabezpečenie</h2>
        <p>
          Heslá ukladáme iba v podobe hashu. Komunikácia je šifrovaná (HTTPS), prístup k údajom je
          obmedzený a chránený. Napriek tomu nemožno zaručiť absolútnu bezpečnosť. O porušení
          ochrany osobných údajov budeme informovať v súlade s GDPR.
        </p>
      </section>

      <section>
        <h2>8. Cookies</h2>
        <p>
          Používame iba nevyhnutné cookies na prihlásenie. Podrobnosti nájdeš v dokumente{' '}
          <Link href="/cookies">Cookies</Link>.
        </p>
      </section>

      <section>
        <h2>9. Zmeny</h2>
        <p>Tieto informácie môžeme aktualizovať. Aktuálna verzia je vždy dostupná na tejto stránke.</p>
      </section>
    </LegalPage>
  )
}
