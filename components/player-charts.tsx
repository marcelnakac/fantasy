'use client'

import { Area, AreaChart, Bar, BarChart, CartesianGrid, XAxis, YAxis } from 'recharts'
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from '@/components/ui/chart'

export type ChartPoint = {
  round: number
  label: string
  points: number
  cumulative: number
  minutes: number
  played: boolean
}

const pointsConfig = { points: { label: 'Body', color: 'var(--chart-1)' } } satisfies ChartConfig
const cumulativeConfig = { cumulative: { label: 'Body spolu', color: 'var(--chart-3)' } } satisfies ChartConfig
const minutesConfig = { minutes: { label: 'Minúty', color: 'var(--chart-4)' } } satisfies ChartConfig

export function PlayerCharts({ data }: { data: ChartPoint[] }) {
  if (data.length === 0) return null

  return (
    <div className="mt-3 grid gap-3 md:grid-cols-2">
      <ChartCard title="Body za kolo" description="Fantasy body získané v jednotlivých kolách">
        <ChartContainer config={pointsConfig} className="aspect-[16/9] w-full">
          <BarChart data={data} margin={{ left: -16, right: 8, top: 8 }} accessibilityLayer>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} />
            <YAxis tickLine={false} axisLine={false} allowDecimals={false} width={40} />
            <ChartTooltip content={<ChartTooltipContent labelKey="round" labelFormatter={(_, p) => roundLabel(p)} />} />
            <Bar dataKey="points" fill="var(--color-points)" radius={4} />
          </BarChart>
        </ChartContainer>
      </ChartCard>

      <ChartCard title="Vývoj bodov" description="Kumulatívny súčet bodov v sezóne">
        <ChartContainer config={cumulativeConfig} className="aspect-[16/9] w-full">
          <AreaChart data={data} margin={{ left: -16, right: 8, top: 8 }} accessibilityLayer>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} />
            <YAxis tickLine={false} axisLine={false} allowDecimals={false} width={40} />
            <ChartTooltip content={<ChartTooltipContent labelKey="round" labelFormatter={(_, p) => roundLabel(p)} />} />
            <Area
              dataKey="cumulative"
              type="monotone"
              fill="var(--color-cumulative)"
              fillOpacity={0.2}
              stroke="var(--color-cumulative)"
              strokeWidth={2}
            />
          </AreaChart>
        </ChartContainer>
      </ChartCard>

      <ChartCard title="Odohrané minúty" description="Čas na ihrisku v každom zápase" className="md:col-span-2">
        <ChartContainer config={minutesConfig} className="aspect-[16/6] w-full">
          <BarChart data={data} margin={{ left: -16, right: 8, top: 8 }} accessibilityLayer>
            <CartesianGrid vertical={false} />
            <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} />
            <YAxis tickLine={false} axisLine={false} domain={[0, 90]} ticks={[0, 45, 90]} width={40} />
            <ChartTooltip content={<ChartTooltipContent labelKey="round" labelFormatter={(_, p) => roundLabel(p)} />} />
            <Bar dataKey="minutes" fill="var(--color-minutes)" radius={4} />
          </BarChart>
        </ChartContainer>
      </ChartCard>
    </div>
  )
}

function roundLabel(payload: readonly { payload?: { round?: number } }[]) {
  const round = payload?.[0]?.payload?.round
  return round ? `${round}. kolo` : ''
}

function ChartCard({
  title,
  description,
  className,
  children,
}: {
  title: string
  description: string
  className?: string
  children: React.ReactNode
}) {
  return (
    <figure className={`rounded-xl border bg-card p-4 ${className ?? ''}`}>
      <figcaption>
        <p className="text-sm font-semibold">{title}</p>
        <p className="text-xs text-muted-foreground">{description}</p>
      </figcaption>
      <div className="mt-3">{children}</div>
    </figure>
  )
}
