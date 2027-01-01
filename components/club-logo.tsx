import { ClubShirt } from '@/components/club-shirt'
import { cn } from '@/lib/utils'

export function ClubLogo({
  logoUrl,
  color,
  name,
  className,
}: {
  logoUrl: string | null
  color: string
  name: string
  className?: string
}) {
  if (!logoUrl) return <ClubShirt color={color} className={className} />

  return (
    // eslint-disable-next-line @next/next/no-img-element -- erby sú malé externé obrázky zo Sportnetu
    <img
      src={logoUrl}
      alt={`Erb klubu ${name}`}
      loading="lazy"
      decoding="async"
      referrerPolicy="no-referrer"
      className={cn('size-8 shrink-0 object-contain', className)}
    />
  )
}
