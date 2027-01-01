import type { Metadata } from 'next'
import Link from 'next/link'
import { LegalPage, OperatorBlock } from '@/components/legal-page'
import { LEGAL } from '@/lib/legal'

export const metadata: Metadata = {
  title: 'Podmienky používania | Fantasy liga',
  description: 'Podmienky používania služby Fantasy liga, vekové obmedzenie a pravidlá správania.',
}

export default function TermsPage() {
  return (
    <LegalPage
      title="Podmienky používania"
      intro={`Tieto podmienky upravujú používanie webovej hry ${LEGAL.siteName} (ďalej „služba“). Registráciou alebo používaním služby s nimi súhlasíš.`}
    >
      <section>
        <h2>1. Prevádzkovateľ</h2>
        <OperatorBlock />
      </section>

      <section>
        <h2>2. Čo je {LEGAL.siteName}</h2>
        <p>
          {LEGAL.siteName} je bezplatná zábavná hra (fantasy futbal) pre amatérske súťaže. Používatelia si
          skladajú virtuálne tímy z hráčov a získavajú virtuálne body podľa výsledkov reálnych zápasov.
        </p>
        <ul>
          <li>Hra je bezplatná. Nevyberáme vstupné, poplatky ani žiadne platby.</li>
          <li>
            Nejde o hazardnú hru ani o stávkovanie v zmysle zákona č. 30/2019 Z. z. o hazardných hrách.
            Nemožno vložiť ani vyhrať peniaze alebo iné majetkové hodnoty.
          </li>
          <li>
            Virtuálne rozpočty, body a umiestnenia nemajú žiadnu peňažnú hodnotu a nie je možné ich
            vymeniť za peniaze ani tovar.
          </li>
        </ul>
      </section>

      <section>
        <h2>3. Vekové obmedzenie</h2>
        <p>
          Službu môžu používať výlučne osoby, ktoré dovŕšili <strong>{LEGAL.minAge} rokov</strong>. Pri
          registrácii je používateľ povinný uviesť pravdivý dátum narodenia a potvrdiť svoju plnoletosť.
          Ak zistíme alebo nadobudneme dôvodné podozrenie, že používateľ je mladší, účet bez
          upozornenia zrušíme a súvisiace údaje vymažeme.
        </p>
        <p>
          Ak si rodič alebo zákonný zástupca všimne, že jeho dieťa sa zaregistrovalo, požiadaj nás o
          zrušenie účtu na {LEGAL.contactEmail}.
        </p>
      </section>

      <section>
        <h2>4. Používateľský účet</h2>
        <ul>
          <li>Pri registrácii uvádzaš pravdivé údaje. Účet je osobný a nie je prenosný.</li>
          <li>Môžeš mať iba jeden účet. Si zodpovedný za zachovanie dôvernosti hesla.</li>
          <li>
            Účet môžeš kedykoľvek zrušiť na stránke <Link href="/ucet">Môj účet</Link>. Zrušením sa
            vymažú tvoje osobné údaje a tímy.
          </li>
        </ul>
      </section>

      <section>
        <h2>5. Pravidlá správania</h2>
        <p>Je zakázané najmä:</p>
        <ul>
          <li>používať prezývky alebo názvy tímov/skupín, ktoré sú vulgárne, nenávistné, urážlivé alebo porušujú práva iných;</li>
          <li>vydávať sa za inú osobu, klub alebo organizáciu;</li>
          <li>obchádzať zabezpečenie, automatizovane sťahovať obsah, preťažovať službu alebo ju zneužívať;</li>
          <li>používať službu na protiprávne účely vrátane stávkovania, podvodov alebo spamu;</li>
          <li>vytvárať viac účtov na získanie výhody.</li>
        </ul>
        <p>
          Pri porušení môžeme obsah odstrániť, účet dočasne zablokovať alebo zrušiť bez nároku na
          náhradu.
        </p>
      </section>

      <section>
        <h2>6. Údaje o hráčoch a zápasoch</h2>
        <p>
          Zobrazované údaje o súťažiach, kluboch, zápasoch a hráčoch pochádzajú z verejne dostupných
          zdrojov (výsledkové a štatistické údaje amatérskych súťaží). Mená hráčov sa zobrazujú v
          skrátenej podobe (iniciála krstného mena a priezvisko), aby sme obmedzili rozsah spracúvaných
          údajov. Údaje sú informatívne, môžu byť neúplné alebo oneskorené a nezaručujeme ich
          správnosť.
        </p>
        <p>
          Ak si hráč, klub alebo iná dotknutá osoba želá opravu alebo odstránenie svojich údajov zo
          služby, napíš nám na {LEGAL.contactEmail}. Žiadosti vybavíme bez zbytočného odkladu. Pozri
          aj <Link href="/ochrana-osobnych-udajov">Ochrana osobných údajov</Link>.
        </p>
      </section>

      <section>
        <h2>7. Nezávislosť a ochranné známky</h2>
        <p>
          {LEGAL.siteName} je nezávislý fanúšikovský projekt. Nie je oficiálnou službou, partnerom ani
          zástupcom žiadneho futbalového zväzu, ligy, klubu ani hráča a nie je nimi schválený ani
          sponzorovaný. Názvy klubov a súťaží sa používajú len na identifikáciu a patria ich
          vlastníkom.
        </p>
      </section>

      <section>
        <h2>8. Dostupnosť a zmeny služby</h2>
        <p>
          Službu poskytujeme „tak, ako je“. Nezaručujeme jej nepretržitú dostupnosť ani bezchybnosť.
          Službu alebo jej časti môžeme kedykoľvek zmeniť, pozastaviť alebo ukončiť. Pravidlá
          bodovania sú uvedené na stránke <Link href="/pravidla">Pravidlá</Link> a môžu sa upraviť.
        </p>
      </section>

      <section>
        <h2>9. Obmedzenie zodpovednosti</h2>
        <p>
          V rozsahu povolenom právnymi predpismi nezodpovedáme za škody vzniknuté používaním služby
          alebo nemožnosťou ju používať, ani za správnosť údajov tretích strán. Týmto nie sú dotknuté
          zákonné práva spotrebiteľa ani zodpovednosť, ktorú nemožno vylúčiť (napr. za škodu na zdraví
          alebo úmyselné konanie).
        </p>
      </section>

      <section>
        <h2>10. Duševné vlastníctvo</h2>
        <p>
          Dizajn, kód a texty služby sú chránené autorským právom. Bez nášho súhlasu ich nesmieš
          kopírovať ani šíriť, okrem prípadov povolených zákonom. Obsah, ktorý vytváraš (napr. názov
          tímu), nám poskytuješ na zobrazenie v rámci služby.
        </p>
      </section>

      <section>
        <h2>11. Ochrana osobných údajov a cookies</h2>
        <p>
          Spracúvanie osobných údajov popisuje dokument{' '}
          <Link href="/ochrana-osobnych-udajov">Ochrana osobných údajov</Link>, používanie cookies
          dokument <Link href="/cookies">Cookies</Link>.
        </p>
      </section>

      <section>
        <h2>12. Riešenie sporov</h2>
        <p>
          Právny vzťah sa riadi právom Slovenskej republiky. Ak si spotrebiteľ, môžeš sa so sťažnosťou
          obrátiť na nás na {LEGAL.contactEmail}. Ak nebudeš s vybavením spokojný, máš právo podať
          návrh na alternatívne riešenie sporu Slovenskej obchodnej inšpekcii (
          <a href="https://www.soi.sk" target="_blank" rel="noreferrer">
            www.soi.sk
          </a>
          ) alebo inému oprávnenému subjektu. Platformu online riešenia sporov nájdeš na{' '}
          <a href="https://ec.europa.eu/consumers/odr" target="_blank" rel="noreferrer">
            ec.europa.eu/consumers/odr
          </a>
          .
        </p>
      </section>

      <section>
        <h2>13. Zmena podmienok</h2>
        <p>
          Podmienky môžeme aktualizovať. O podstatných zmenách ťa budeme informovať v službe.
          Pokračovaním v používaní služby po zmene vyjadruješ súhlas s novým znením. Aktuálna verzia:{' '}
          {LEGAL.termsVersion}.
        </p>
      </section>
    </LegalPage>
  )
}
