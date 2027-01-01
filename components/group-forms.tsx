'use client'

import { useActionState } from 'react'
import { createGroup, joinGroup } from '@/app/actions/groups'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export function CreateGroupForm({ leagueSlug }: { leagueSlug: string }) {
  const [state, action, pending] = useActionState(createGroup, null)
  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="league" value={leagueSlug} />
      <div className="flex flex-col gap-2">
        <Label htmlFor="group-name">Názov skupiny</Label>
        <Input
          id="group-name"
          name="name"
          required
          minLength={3}
          maxLength={30}
          placeholder="napr. Partia z lavičky"
        />
      </div>
      {state?.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
      <Button type="submit" disabled={pending}>
        {pending ? 'Vytváram…' : 'Vytvoriť skupinu'}
      </Button>
    </form>
  )
}

export function JoinGroupForm({
  leagueSlug,
  defaultCode,
}: {
  leagueSlug: string
  defaultCode?: string
}) {
  const [state, action, pending] = useActionState(joinGroup, null)
  return (
    <form action={action} className="flex flex-col gap-4">
      <input type="hidden" name="league" value={leagueSlug} />
      <div className="flex flex-col gap-2">
        <Label htmlFor="group-code">Prístupový kód</Label>
        <Input
          id="group-code"
          name="code"
          required
          maxLength={8}
          defaultValue={defaultCode}
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          placeholder="ABC123"
          className="font-mono uppercase tracking-[0.3em]"
        />
      </div>
      {state?.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
      <Button type="submit" disabled={pending}>
        {pending ? 'Pripájam…' : 'Pripojiť sa'}
      </Button>
    </form>
  )
}
