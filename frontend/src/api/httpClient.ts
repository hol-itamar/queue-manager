import { config } from '../config'
import { computeStats } from '../lib/stats'
import type { QueueApi } from './client'
import { ApiError, messageFromErrorBody } from './errors'
import { staffSession } from './session'
import type { HistoryEntry, HistoryParams, Page, QueueSnapshot } from './types'

const REQUEST_TIMEOUT_MS = 10_000
/** Most history rows fetched at once. Paging and filtering then happen in the browser. */
const HISTORY_FETCH_LIMIT = 200

/**
 * Real backend client. The only file that knows URLs and HTTP verbs.
 * If an endpoint in API.py ends up with a different path, change it here.
 */
export function createHttpClient(baseUrl: string): QueueApi {
  async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
    const headers: Record<string, string> = {}
    if (body !== undefined) headers['Content-Type'] = 'application/json'
    const token = staffSession.token()
    if (token) headers.Authorization = `Bearer ${token}`

    let res: Response
    try {
      res = await fetch(`${baseUrl}${path}`, {
        method,
        headers,
        body: body === undefined ? undefined : JSON.stringify(body),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
      })
    } catch (err) {
      const timedOut = err instanceof DOMException && err.name === 'TimeoutError'
      throw new ApiError(0, timedOut ? 'Request timed out' : 'Network error')
    }

    if (res.status === 204) return undefined as T

    const text = await res.text()
    let data: unknown = undefined
    if (text) {
      try {
        data = JSON.parse(text)
      } catch {
        data = text
      }
    }

    if (!res.ok) {
      // The server no longer accepts our token: forget it so the UI asks to sign in again.
      if (res.status === 401 && token) staffSession.clear()
      throw new ApiError(res.status, messageFromErrorBody(data, `${res.status} ${res.statusText}`))
    }
    return data as T
  }

  /** Accepts a list, or a {items: [...]} page. Fills fields older history rows may lack. */
  function normalizeHistory(data: unknown): HistoryEntry[] {
    const rows = Array.isArray(data) ? data : ((data as { items?: unknown[] } | null)?.items ?? [])
    return (rows as Partial<HistoryEntry>[])
      .map((r) => ({
        id: Number(r.id),
        name: String(r.name ?? ''),
        priority: r.priority ?? null,
        joined_at: Number(r.joined_at),
        ended_at: Number(r.ended_at),
        outcome: r.outcome === 'abandoned' ? ('abandoned' as const) : ('served' as const),
        wait_seconds: r.wait_seconds ?? Number(r.ended_at) - Number(r.joined_at),
      }))
      .sort((a, b) => b.ended_at - a.ended_at) // newest first, whatever order the backend used
  }

  async function fetchHistory(): Promise<HistoryEntry[]> {
    return normalizeHistory(await request('GET', `/history?limit=${HISTORY_FETCH_LIMIT}`))
  }

  const snapshot = () => request<QueueSnapshot>('GET', '/queue')

  return {
    health: () => request('GET', '/health'),
    settings: () => request('GET', '/settings'),
    login: (password) => request('POST', '/auth/login', { password }),

    snapshot,
    join: (body) =>
      config.features.joinJsonBody
        ? request('POST', '/queue', body)
        : request('POST', `/queue?${new URLSearchParams({ name: body.name, priority: body.priority })}`),

    serveNext: async (body) => {
      try {
        // 204 (or 404) = nobody waiting. Both are normal, not errors.
        const served = await request<HistoryEntry | undefined>('POST', '/queue/serve', config.features.deskLineFilter ? body : undefined)
        return served ?? null
      } catch (err) {
        if (err instanceof ApiError && err.isNotFound) return null
        throw err
      }
    },

    leave: (ticketId) => request('DELETE', `/queue/${ticketId}`),

    // The backend returns up to `limit` rows; paging and the outcome filter run here.
    history: async (params: HistoryParams = {}) => {
      const limit = params.limit ?? 50
      const offset = params.offset ?? 0
      const all = (await fetchHistory()).filter((e) => !params.outcome || e.outcome === params.outcome)
      return { items: all.slice(offset, offset + limit), total: all.length, limit, offset } satisfies Page<HistoryEntry>
    },

    stats: async () => {
      if (config.features.statsEndpoint) return request('GET', '/stats')
      const [snap, history] = await Promise.all([snapshot(), fetchHistory()])
      return computeStats(snap, history)
    },
  }
}
