'use client'

import { useActionState } from 'react'
import { createTeam } from '@/app/actions/team'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'

export function CreateTeamForm({ leagueSlug, leagueName }: { leagueSlug: string; leagueName: string }) {
  const [state, action, pending] = useActionState(createTeam, null)
  return (
    <div className="w-full max-w-md rounded-xl border bg-card p-6 shadow-sm">
      <h1 className="text-2xl font-semibold tracking-tight">Pomenuj svoj tím</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Súťaž: {leagueName}. Názov uvidia ostatní v tabuľke. Potom si vyberieš 15 hráčov za 100 M€.
      </p>
      <form action={action} className="mt-6 flex flex-col gap-4">
        <input type="hidden" name="league" value={leagueSlug} />
        <div className="flex flex-col gap-2">
          <Label htmlFor="team-name">Názov tímu</Label>
          <Input
            id="team-name"
            name="name"
            required
            minLength={3}
            maxLength={30}
            placeholder="napr. FC Kysucký Expres"
          />
        </div>
        {state?.error && (
          <p role="alert" className="text-sm text-destructive">
            {state.error}
          </p>
        )}
        <Button type="submit" disabled={pending}>
          {pending ? 'Vytváram…' : 'Vytvoriť tím'}
        </Button>
      </form>
    </div>
  )
}
