import { createContext, use } from 'react'

/**
 * "Live" = views poll the backend every VITE_POLL_INTERVAL_MS.
 * Polling also pauses by itself while the tab is hidden (TanStack Query
 * default), so idle tabs cost the backend nothing.
 */
export interface LiveUpdates {
  live: boolean
  setLive: (live: boolean) => void
  /** Pass straight to useQuery's refetchInterval. */
  interval: number | false
}

export const LiveUpdatesContext = createContext<LiveUpdates | null>(null)

export function useLiveUpdates(): LiveUpdates {
  const ctx = use(LiveUpdatesContext)
  if (!ctx) throw new Error('useLiveUpdates must be used inside <LiveUpdatesProvider>')
  return ctx
}
