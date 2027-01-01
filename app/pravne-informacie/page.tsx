import type { Metadata } from 'next'
import Link from 'next/link'
import { LegalPage, OperatorBlock } from '@/components/legal-page'
import { LEGAL } from '@/lib/legal'

export const metadata: Metadata = {
  title: 'Právne informácie | Fantasy liga',
  description: 'Identifikácia prevádzkovateľa, upozornenie o nezávislosti projektu a zodpovedná hra.',
}

export default function LegalInfoPage() {
  return (
    <LegalPage title="Právne informácie">
      <section>
        <h2>Prevádzkovateľ služby</h2>
        <p>Informácie podľa zákona č. 22/2004 Z. z. o elektronickom obchode:</p>
        <OperatorBlock />
      </section>

      <section>
        <h2>Nezávislý fanúšikovský projekt</h2>
        <p>
          {LEGAL.siteName} nie je oficiálnou službou ani partnerom žiadneho futbalového zväzu, ligy,
          klubu alebo hráča a nie je nimi schválená ani sponzorovaná. Názvy klubov a súťaží sa
          používajú iba na identifikáciu a patria ich vlastníkom.
        </p>
      </section>

      <section>
        <h2>Nie je to hazardná hra</h2>
        <p>
          Hra je bezplatná, používa iba virtuálne body a rozpočty a nie je možné v nej vložiť ani
          vyhrať peniaze. Nejde o stávkovanie ani hazardnú hru. Ak ťa trápi hranie hazardných hier
          alebo stávkovanie, obráť sa na odbornú pomoc, napr. na národnú linku pre závislých.
        </p>
      </section>

      <section>
        <h2>Vekové obmedzenie</h2>
        <p>Služba je určená iba osobám starším ako {LEGAL.minAge} rokov.</p>
      </section>

      <section>
        <h2>Nahlásenie obsahu a opravy údajov</h2>
        <p>
          Ak nájdeš protiprávny obsah, nesprávny údaj alebo chceš požiadať o odstránenie svojich
          údajov (napr. ako hráč alebo zástupca klubu), napíš na {LEGAL.contactEmail}. Uveď, o aký
          obsah ide (odkaz na stránku) a prečo. Žiadosť posúdime a obsah v odôvodnených prípadoch
          rýchlo odstránime alebo opravíme.
        </p>
      </section>

      <section>
        <h2>Ďalšie dokumenty</h2>
        <ul>
          <li><Link href="/obchodne-podmienky">Podmienky používania</Link></li>
          <li><Link href="/ochrana-osobnych-udajov">Ochrana osobných údajov</Link></li>
          <li><Link href="/cookies">Cookies</Link></li>
        </ul>
      </section>
    </LegalPage>
  )
}
