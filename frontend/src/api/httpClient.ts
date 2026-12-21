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

  /**
   * The current API returns SQLite rows as arrays: [rowid, id, name, start_time, end_time].
   * Contract-shaped objects are accepted too, so either backend version works.
   */
  type Row = unknown[] | Record<string, unknown>
  const field = (row: Row, index: number, key: string) => (Array.isArray(row) ? row[index] : row[key])
  /** Fields that only exist in the object (contract) form. */
  const objectField = (row: Row, key: string) => (Array.isArray(row) ? undefined : row[key])

  /** History rows, newest first. Fills fields the current history table doesn't store. */
  function normalizeHistory(data: unknown): HistoryEntry[] {
    const rows = (Array.isArray(data) ? data : ((data as { items?: unknown[] } | null)?.items ?? [])) as Row[]
    return rows
      .map((r) => {
        const joined = Number(field(r, 3, 'joined_at'))
        const ended = Number(field(r, 4, 'ended_at'))
        const outcome = objectField(r, 'outcome')
        const wait = objectField(r, 'wait_seconds')
        return {
          id: Number(field(r, 1, 'id')),
          name: String(field(r, 2, 'name') ?? ''),
          priority: (objectField(r, 'priority') as string | undefined) ?? null,
          joined_at: joined,
          ended_at: ended,
          outcome: outcome === 'abandoned' ? ('abandoned' as const) : ('served' as const),
          wait_seconds: typeof wait === 'number' ? wait : ended - joined,
        }
      })
      .sort((a, b) => b.ended_at - a.ended_at)
  }

  async function fetchHistory(): Promise<HistoryEntry[]> {
    return normalizeHistory(await request('GET', `/history?limit=${HISTORY_FETCH_LIMIT}`))
  }

  // Capacity comes from /settings when /queue doesn't include it. Fetched once.
  let capacity: Promise<number> | null = null
  const getCapacity = () =>
    (capacity ??= request<{ max_capacity?: number }>('GET', '/settings')
      .then((s) => s.max_capacity ?? 0)
      .catch((err) => {
        capacity = null
        throw err
      }))

  /** Accepts the contract shape or the current one: a bare list of {priority, tickets: rows | null}. */
  async function snapshot(): Promise<QueueSnapshot> {
    const data = await request<unknown>('GET', '/queue')
    const contract = !Array.isArray(data) ? (data as Partial<QueueSnapshot>) : null
    const rawLines = (contract?.lines ?? data) as { priority: string; tickets: Row[] | null }[]
    const lines = rawLines.map((line) => ({
      priority: line.priority,
      tickets: (line.tickets ?? []).map((t) => ({
        id: Number(field(t, 1, 'id')),
        name: String(field(t, 2, 'name') ?? ''),
        priority: line.priority,
        joined_at: Number(field(t, 3, 'joined_at')),
      })),
    }))
    const waiting = lines.reduce((sum, l) => sum + l.tickets.length, 0)
    return { lines, waiting, capacity: contract?.capacity ?? (await getCapacity()) }
  }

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
      // History failing (or missing) shouldn't hide the live numbers from the line.
      const [snap, history] = await Promise.all([snapshot(), fetchHistory().catch(() => [])])
      return computeStats(snap, history)
    },
  }
}
