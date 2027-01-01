import Link from 'next/link'
import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

export function playerHref(leagueSlug: string, playerId: number) {
  return `/liga/${leagueSlug}/hraci/${playerId}`
}

export function PlayerLink({
  leagueSlug,
  id,
  name,
  className,
  children,
}: {
  leagueSlug: string
  id: number | null | undefined
  name: string | null | undefined
  className?: string
  children?: ReactNode
}) {
  const label = children ?? name ?? 'Neznámy hráč'
  if (!id) return <span className={className}>{label}</span>
  return (
    <Link
      href={playerHref(leagueSlug, id)}
      className={cn('hover:text-primary hover:underline focus-visible:underline', className)}
    >
      {label}
    </Link>
  )
}
