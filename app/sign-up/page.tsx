import { redirect } from 'next/navigation'
import { AuthForm } from '@/components/auth-form'
import { getSession } from '@/lib/queries'

export default async function SignUpPage() {
  const session = await getSession()
  if (session?.user) redirect('/')
  return (
    <main className="flex min-h-[calc(100dvh-3.5rem)] items-center justify-center px-4 py-12">
      <AuthForm mode="sign-up" />
    </main>
  )
}
