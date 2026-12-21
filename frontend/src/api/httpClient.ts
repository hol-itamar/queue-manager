import type { QueueApi } from './client'
import { ApiError, messageFromErrorBody } from './errors'
import { staffSession } from './session'
import type { HistoryEntry, HistoryParams, Page } from './types'

const REQUEST_TIMEOUT_MS = 10_000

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

  return {
    health: () => request('GET', '/health'),
    settings: () => request('GET', '/settings'),
    login: (password) => request('POST', '/auth/login', { password }),

    snapshot: () => request('GET', '/queue'),
    join: (body) => request('POST', '/queue', body),

    serveNext: async (body) => {
      try {
        // 204 (or 404) = nobody waiting. Both are normal, not errors.
        const served = await request<HistoryEntry | undefined>('POST', '/queue/serve', body)
        return served ?? null
      } catch (err) {
        if (err instanceof ApiError && err.isNotFound) return null
        throw err
      }
    },

    leave: (ticketId) => request('DELETE', `/queue/${ticketId}`),

    history: (params: HistoryParams = {}) => {
      const search = new URLSearchParams()
      if (params.limit !== undefined) search.set('limit', String(params.limit))
      if (params.offset !== undefined) search.set('offset', String(params.offset))
      if (params.outcome) search.set('outcome', params.outcome)
      const qs = search.toString()
      return request<Page<HistoryEntry>>('GET', `/history${qs ? `?${qs}` : ''}`)
    },

    stats: () => request('GET', '/stats'),
  }
}
