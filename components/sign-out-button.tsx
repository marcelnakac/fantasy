'use client'

import { LogOut } from 'lucide-react'
import { useRouter } from 'next/navigation'
import { useTransition } from 'react'
import { Button } from '@/components/ui/button'
import { authClient } from '@/lib/auth-client'

export function SignOutButton() {
  const router = useRouter()
  const [pending, startTransition] = useTransition()

  return (
    <Button
      variant="ghost"
      size="sm"
      disabled={pending}
      className="text-primary-foreground hover:bg-primary-foreground/10 hover:text-primary-foreground"
      onClick={() =>
        startTransition(async () => {
          await authClient.signOut()
          router.push('/')
          router.refresh()
        })
      }
    >
      <LogOut className="size-4" aria-hidden />
      <span className="sr-only sm:not-sr-only">Odhlásiť</span>
    </Button>
  )
}
