import { LEGAL } from '@/lib/legal'

export function LegalPage({
  title,
  intro,
  children,
}: {
  title: string
  intro?: string
  children: React.ReactNode
}) {
  return (
    <main className="mx-auto w-full max-w-3xl px-4 py-10">
      <h1 className="text-3xl font-semibold tracking-tight text-balance">{title}</h1>
      <p className="mt-2 text-sm text-muted-foreground">
        Posledná aktualizácia: {LEGAL.lastUpdated}
      </p>
      {intro && <p className="mt-4 leading-relaxed text-pretty">{intro}</p>}
      <div className="mt-8 flex flex-col gap-8 leading-relaxed [&_a]:font-medium [&_a]:text-primary [&_a]:underline-offset-4 hover:[&_a]:underline [&_h2]:text-xl [&_h2]:font-semibold [&_h2]:tracking-tight [&_li]:text-pretty [&_p]:text-pretty [&_section]:flex [&_section]:flex-col [&_section]:gap-3 [&_ul]:ml-5 [&_ul]:flex [&_ul]:list-disc [&_ul]:flex-col [&_ul]:gap-1.5">
        {children}
      </div>
    </main>
  )
}

export function OperatorBlock() {
  return (
    <p className="rounded-lg border bg-card p-4 text-sm">
      <strong>{LEGAL.operatorName}</strong>
      <br />
      {LEGAL.operatorAddress}
      <br />
      IČO: {LEGAL.operatorId}
      <br />
      {LEGAL.registry}
      <br />
      E-mail: {LEGAL.contactEmail}
    </p>
  )
}
