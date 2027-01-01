'use client'

import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { authClient } from '@/lib/auth-client'

export function DeleteAccountForm() {
  const router = useRouter()
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!window.confirm('Naozaj chceš natrvalo zrušiť účet a zmazať všetky svoje údaje? Túto akciu nemožno vrátiť.')) {
      return
    }
    setError(null)
    setLoading(true)
    const { error } = await authClient.deleteUser({ password })
    setLoading(false)
    if (error) {
      console.error('[account-delete]', error)
      setError('Účet sa nepodarilo zrušiť. Skontroluj heslo a skús to znova.')
      return
    }
    router.push('/')
    router.refresh()
  }

  return (
    <form onSubmit={onSubmit} className="flex max-w-sm flex-col gap-3">
      <div className="flex flex-col gap-2">
        <Label htmlFor="delete-password">Pre potvrdenie zadaj heslo</Label>
        <Input
          id="delete-password"
          type="password"
          required
          autoComplete="current-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
      </div>
      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" variant="destructive" disabled={loading || !password}>
        {loading ? 'Ruším…' : 'Natrvalo zrušiť účet'}
      </Button>
    </form>
  )
}
