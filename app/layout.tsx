import { Analytics } from '@vercel/analytics/next'
import type { Metadata, Viewport } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import { Suspense } from 'react'
import { ResultsRefresher } from '@/components/results-refresher'
import { SiteFooter } from '@/components/site-footer'
import { SiteHeader } from '@/components/site-header'
import { Toaster } from '@/components/ui/sonner'
import './globals.css'

const geistSans = Geist({ subsets: ['latin', 'latin-ext'], variable: '--font-geist-sans' })
const geistMono = Geist_Mono({ subsets: ['latin', 'latin-ext'], variable: '--font-geist-mono' })

export const metadata: Metadata = {
  title: 'Fantasy liga',
  description:
    'Fantasy futbal pre 3. až 8. ligu východoslovenského, stredoslovenského, západoslovenského a bratislavského futbalového zväzu. V každej súťaži si poskladaj vlastný tím, vyber kapitána a súťaž s kamarátmi o body každé kolo.',
  generator: 'v0.app',
  icons: {
    icon: [
      { url: '/icon-light-32x32.png', media: '(prefers-color-scheme: light)' },
      { url: '/icon-dark-32x32.png', media: '(prefers-color-scheme: dark)' },
      { url: '/icon.svg', type: 'image/svg+xml' },
    ],
    apple: '/apple-icon.png',
  },
}

// Background result refreshes run after the response, so pages need room to finish them.
export const maxDuration = 300

export const viewport: Viewport = {
  themeColor: '#1f5a43',
}

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode
}>) {
  return (
    <html lang="sk" className={`${geistSans.variable} ${geistMono.variable} bg-background`}>
      <body className="min-h-dvh font-sans antialiased">
        <SiteHeader />
        {children}
        <SiteFooter />
        <Suspense fallback={null}>
          <ResultsRefresher />
        </Suspense>
        <Toaster position="top-center" />
        {process.env.NODE_ENV === 'production' && <Analytics />}
      </body>
    </html>
  )
}
