'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { isAdult } from '@/lib/age'
import { authClient } from '@/lib/auth-client'
import { LEGAL } from '@/lib/legal'

const REGISTER_ERRORS: Record<string, string> = {
  AGE_REQUIREMENT_NOT_MET: `Registrácia je možná len pre osoby vo veku ${LEGAL.minAge} rokov a viac.`,
  TERMS_NOT_ACCEPTED: 'Na registráciu musíš súhlasiť s podmienkami používania.',
}

export function AuthForm({ mode }: { mode: 'sign-in' | 'sign-up' }) {
  const router = useRouter()
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const isSignUp = mode === 'sign-up'
  const today = new Date().toISOString().slice(0, 10)

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault()
    setError(null)
    const form = new FormData(e.currentTarget)
    if (form.get('website')) {
      // Bots fill the hidden honeypot field; humans never see it.
      setError('Registrácia sa nepodarila. Skús to znova.')
      return
    }
    const email = String(form.get('email'))
    const password = String(form.get('password'))

    if (isSignUp) {
      const birthDate = String(form.get('birthDate') ?? '')
      if (!isAdult(birthDate, LEGAL.minAge)) {
        setError(REGISTER_ERRORS.AGE_REQUIREMENT_NOT_MET)
        return
      }
      if (form.get('acceptTerms') !== 'on' || form.get('confirmAge') !== 'on') {
        setError(REGISTER_ERRORS.TERMS_NOT_ACCEPTED)
        return
      }
    }

    setLoading(true)
    const { error } = isSignUp
      ? await authClient.signUp.email({
          email,
          password,
          name: String(form.get('name')),
          birthDate: String(form.get('birthDate')),
          acceptTerms: true,
        } as Parameters<typeof authClient.signUp.email>[0])
      : await authClient.signIn.email({ email, password })

    setLoading(false)
    if (error) {
      console.error('[auth]', error)
      const known = error.message ? REGISTER_ERRORS[error.message] : undefined
      if (error.status === 429) {
        setError('Príliš veľa pokusov. Počkaj niekoľko minút a skús to znova.')
        return
      }
      setError(
        known ??
          (isSignUp
            ? 'Registrácia sa nepodarila. Skontroluj údaje (heslo min. 8 znakov).'
            : 'Nesprávny e-mail alebo heslo.'),
      )
      return
    }
    router.push('/')
    router.refresh()
  }

  return (
    <div className="w-full max-w-sm rounded-xl border bg-card p-6 shadow-sm">
      <h1 className="text-2xl font-semibold tracking-tight text-balance">
        {isSignUp ? 'Vytvor si účet' : 'Vitaj späť'}
      </h1>
      <p className="mt-1 text-sm text-muted-foreground">
        {isSignUp
          ? 'Zaregistruj sa a poskladaj svoj fantasy tím. Hra je zdarma a určená len pre plnoletých.'
          : 'Prihlás sa a uprav svoj tím pred ďalším kolom.'}
      </p>
      <form onSubmit={onSubmit} className="mt-6 flex flex-col gap-4">
        <div aria-hidden="true" className="absolute -left-[9999px] h-0 w-0 overflow-hidden">
          <label htmlFor="website">Web</label>
          <input id="website" name="website" type="text" tabIndex={-1} autoComplete="off" />
        </div>
        {isSignUp && (
          <div className="flex flex-col gap-2">
            <Label htmlFor="name">Prezývka</Label>
            <Input id="name" name="name" required maxLength={40} autoComplete="nickname" />
            <p className="text-xs text-muted-foreground">
              Môže sa zobrazovať ostatným hráčom. Nemusí to byť tvoje skutočné meno.
            </p>
          </div>
        )}
        <div className="flex flex-col gap-2">
          <Label htmlFor="email">E-mail</Label>
          <Input id="email" name="email" type="email" required autoComplete="email" />
        </div>
        <div className="flex flex-col gap-2">
          <Label htmlFor="password">Heslo</Label>
          <Input
            id="password"
            name="password"
            type="password"
            required
            minLength={8}
            autoComplete={isSignUp ? 'new-password' : 'current-password'}
          />
        </div>
        {isSignUp && (
          <>
            <div className="flex flex-col gap-2">
              <Label htmlFor="birthDate">Dátum narodenia</Label>
              <Input
                id="birthDate"
                name="birthDate"
                type="date"
                required
                min="1900-01-01"
                max={today}
                autoComplete="bday"
              />
              <p className="text-xs text-muted-foreground">
                Slúži len na overenie, že máš aspoň {LEGAL.minAge} rokov. Dátum neukladáme, uložíme
                iba potvrdenie plnoletosti.
              </p>
            </div>
            <div className="flex flex-col gap-3 text-sm">
              <label className="flex items-start gap-2">
                <input
                  type="checkbox"
                  name="confirmAge"
                  required
                  className="mt-1 size-4 shrink-0 accent-primary"
                />
                <span>Potvrdzujem, že mám aspoň {LEGAL.minAge} rokov.</span>
              </label>
              <label className="flex items-start gap-2">
                <input
                  type="checkbox"
                  name="acceptTerms"
                  required
                  className="mt-1 size-4 shrink-0 accent-primary"
                />
                <span>
                  Súhlasím s{' '}
                  <Link
                    href="/obchodne-podmienky"
                    target="_blank"
                    className="font-medium text-primary underline-offset-4 hover:underline"
                  >
                    podmienkami používania
                  </Link>{' '}
                  a beriem na vedomie{' '}
                  <Link
                    href="/ochrana-osobnych-udajov"
                    target="_blank"
                    className="font-medium text-primary underline-offset-4 hover:underline"
                  >
                    zásady ochrany osobných údajov
                  </Link>
                  .
                </span>
              </label>
            </div>
          </>
        )}
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <Button type="submit" disabled={loading}>
          {loading ? 'Moment…' : isSignUp ? 'Registrovať' : 'Prihlásiť sa'}
        </Button>
      </form>
      <p className="mt-4 text-center text-sm text-muted-foreground">
        {isSignUp ? 'Už máš účet? ' : 'Nemáš účet? '}
        <Link
          href={isSignUp ? '/sign-in' : '/sign-up'}
          className="font-medium text-primary underline-offset-4 hover:underline"
        >
          {isSignUp ? 'Prihlás sa' : 'Zaregistruj sa'}
        </Link>
      </p>
    </div>
  )
}
