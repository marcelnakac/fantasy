import { Shirt } from 'lucide-react'
import { cn } from '@/lib/utils'

export function ClubShirt({
  color,
  goalkeeper,
  className,
}: {
  color: string
  goalkeeper?: boolean
  className?: string
}) {
  return (
    <Shirt
      aria-hidden
      className={cn('size-8 shrink-0 stroke-[1.5] text-foreground/70', className)}
      fill={goalkeeper ? '#facc15' : color}
    />
  )
}
