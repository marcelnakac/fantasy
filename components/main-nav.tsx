'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { cn } from '@/lib/utils'

export function MainNav({ links }: { links: { href: string; label: string; exact?: boolean }[] }) {
  const pathname = usePathname()
  return (
    <nav aria-label="Hlavná navigácia" className="-mx-1 flex min-w-0 items-center gap-1 overflow-x-auto">
      {links.map((link) => {
        const active = link.exact ? pathname === link.href : pathname.startsWith(link.href)
        return (
          <Link
            key={link.href}
            href={link.href}
            aria-current={active ? 'page' : undefined}
            className={cn(
              'shrink-0 rounded-md px-2.5 py-1.5 text-sm font-medium text-primary-foreground/75 transition-colors hover:bg-primary-foreground/10 hover:text-primary-foreground',
              active && 'bg-primary-foreground/10 text-primary-foreground',
            )}
          >
            {link.label}
          </Link>
        )
      })}
    </nav>
  )
}
