import Link from 'next/link'
import { LEGAL } from '@/lib/legal'

const links = [
  { href: '/obchodne-podmienky', label: 'Podmienky používania' },
  { href: '/ochrana-osobnych-udajov', label: 'Ochrana osobných údajov' },
  { href: '/cookies', label: 'Cookies' },
  { href: '/pravne-informacie', label: 'Právne informácie' },
  { href: '/pravidla', label: 'Pravidlá hry' },
]

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t bg-card">
      <div className="mx-auto flex max-w-6xl flex-col gap-4 px-4 py-8 text-sm text-muted-foreground">
        <nav aria-label="Právne informácie" className="flex flex-wrap gap-x-5 gap-y-2">
          {links.map((l) => (
            <Link key={l.href} href={l.href} className="hover:text-foreground hover:underline">
              {l.label}
            </Link>
          ))}
        </nav>
        <p className="max-w-3xl leading-relaxed text-pretty">
          {LEGAL.siteName} je bezplatná zábavná hra určená osobám od {LEGAL.minAge} rokov. Nejde o
          hazardnú hru ani stávkovanie – používajú sa iba virtuálne body. Nezávislý fanúšikovský
          projekt, nie je spojený so žiadnym zväzom, ligou, klubom ani hráčom. Mená hráčov sú
          skrátené a pochádzajú z verejných zdrojov; žiadosti o opravu alebo odstránenie:{' '}
          {LEGAL.contactEmail}.
        </p>
        <p>
          © {new Date().getFullYear()} {LEGAL.operatorName}
        </p>
      </div>
    </footer>
  )
}
