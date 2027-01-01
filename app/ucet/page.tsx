import type { Metadata } from 'next'
import Link from 'next/link'
import { redirect } from 'next/navigation'
import { DeleteAccountForm } from '@/components/delete-account-form'
import { getSession } from '@/lib/queries'

export const metadata: Metadata = {
  title: 'Môj účet | Fantasy liga',
  robots: { index: false },
}

export default async function AccountPage() {
  const session = await getSession()
  if (!session?.user) redirect('/sign-in')

  return (
    <main className="mx-auto flex w-full max-w-3xl flex-col gap-8 px-4 py-10">
      <div>
        <h1 className="text-3xl font-semibold tracking-tight text-balance">Môj účet</h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {session.user.name} · {session.user.email}
        </p>
      </div>

      <section className="flex flex-col gap-3 rounded-xl border bg-card p-6">
        <h2 className="text-xl font-semibold tracking-tight">Stiahnuť moje údaje</h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Získaš kópiu osobných údajov, ktoré o tebe uchovávame (účet, tímy, skupiny) vo formáte JSON.
        </p>
        <div>
          <a
            href="/api/account/export"
            download
            className="inline-flex h-8 items-center rounded-lg border bg-background px-3 text-sm font-medium hover:bg-muted"
          >
            Stiahnuť údaje (JSON)
          </a>
        </div>
      </section>

      <section className="flex flex-col gap-3 rounded-xl border border-destructive/40 bg-card p-6">
        <h2 className="text-xl font-semibold tracking-tight">Zrušiť účet</h2>
        <p className="text-sm leading-relaxed text-muted-foreground">
          Zrušením účtu sa natrvalo vymažú tvoje osobné údaje, tímy a skupiny, ktorých si vlastníkom.
          Akciu nemožno vrátiť. Viac v{' '}
          <Link href="/ochrana-osobnych-udajov" className="text-primary underline-offset-4 hover:underline">
            zásadách ochrany osobných údajov
          </Link>
          .
        </p>
        <DeleteAccountForm />
      </section>
    </main>
  )
}
