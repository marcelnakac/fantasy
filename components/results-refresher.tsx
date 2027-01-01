import { after, connection } from 'next/server'
import { claimSyncRun, syncResults } from '@/lib/sync/results'

/**
 * Keeps results fresh without a paid cron schedule: on a page view it tries to claim
 * a sync slot (at most one per interval across all instances) and, if won, refreshes
 * results after the response has been sent. Renders nothing.
 */
export async function ResultsRefresher() {
  await connection()
  after(async () => {
    try {
      if (await claimSyncRun('full')) {
        await syncResults({ mode: 'full' })
      } else if (await claimSyncRun('live')) {
        await syncResults({ mode: 'live' })
      }
    } catch (error) {
      console.error('[results-refresher]', error)
    }
  })
  return null
}
