import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../api/client'
import type { HistoryParams, JoinRequest, ServeRequest } from '../api/types'
import { useLiveUpdates } from './liveUpdatesContext'

/**
 * Server state lives in TanStack Query's cache, not in React state or a
 * global store. Every screen reads through these hooks, so two screens
 * showing the same data share one request and one cache entry.
 */
export const keys = {
  health: ['health'] as const,
  settings: ['settings'] as const,
  snapshot: ['queue'] as const,
  stats: ['stats'] as const,
  history: ['history'] as const,
  historyPage: (params: HistoryParams) => ['history', params] as const,
}

// ---------------------------------------------------------------- queries

export function useHealth() {
  return useQuery({ queryKey: keys.health, queryFn: api.health, refetchInterval: 15_000, retry: false })
}

export function useSettings() {
  // Priorities and capacity change only on backend restart.
  return useQuery({ queryKey: keys.settings, queryFn: api.settings, staleTime: 5 * 60_000 })
}

export function useSnapshot() {
  const { interval } = useLiveUpdates()
  return useQuery({ queryKey: keys.snapshot, queryFn: api.snapshot, refetchInterval: interval })
}

export function useStats() {
  const { interval } = useLiveUpdates()
  return useQuery({ queryKey: keys.stats, queryFn: api.stats, refetchInterval: interval })
}

export function useHistory(params: HistoryParams, options: { enabled?: boolean } = {}) {
  const { interval } = useLiveUpdates()
  return useQuery({
    queryKey: keys.historyPage(params),
    queryFn: () => api.history(params),
    refetchInterval: interval,
    // Keep showing the current page while the next one loads: no flicker on paging/filtering.
    placeholderData: keepPreviousData,
    enabled: options.enabled ?? true,
  })
}

// -------------------------------------------------------------- mutations
// Errors are shown as toasts globally (MutationCache in App.tsx), so
// callers only deal with success.

/** Any change to the line can change every view, so refresh them all. Only mounted queries refetch. */
function useRefreshAll() {
  const qc = useQueryClient()
  return () =>
    Promise.all([
      qc.invalidateQueries({ queryKey: keys.snapshot }),
      qc.invalidateQueries({ queryKey: keys.stats }),
      qc.invalidateQueries({ queryKey: keys.history }),
    ])
}

export function useJoin() {
  const refresh = useRefreshAll()
  return useMutation({ mutationFn: (body: JoinRequest) => api.join(body), onSuccess: refresh })
}

export function useServeNext() {
  const refresh = useRefreshAll()
  return useMutation({ mutationFn: (body: ServeRequest) => api.serveNext(body), onSuccess: refresh })
}

export function useLeave() {
  const refresh = useRefreshAll()
  return useMutation({ mutationFn: (ticketId: number) => api.leave(ticketId), onSuccess: refresh })
}
