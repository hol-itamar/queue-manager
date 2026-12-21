import { afterEach, describe, expect, it, vi } from 'vitest'
import { createHttpClient } from './httpClient'

function mockFetch(routes: Record<string, unknown>) {
  const calls: { method: string; url: string; body?: string }[] = []
  vi.stubGlobal('fetch', async (url: string, init: RequestInit) => {
    calls.push({ method: init.method ?? 'GET', url, body: init.body as string | undefined })
    const key = `${init.method} ${url.split('?')[0]}`
    if (!(key in routes)) return new Response(JSON.stringify({ detail: 'Not Found' }), { status: 404 })
    return new Response(JSON.stringify(routes[key]), { status: 200 })
  })
  return calls
}

afterEach(() => vi.unstubAllGlobals())

describe('http client against the implemented API', () => {
  it('sends join as a JSON body', async () => {
    const calls = mockFetch({ 'POST /api/queue': { ticket: { id: 1, name: 'Noa', priority: 'real', joined_at: 1 }, position: 1, average_wait_seconds: null } })
    const res = await createHttpClient('/api').join({ name: 'Noa Levi', priority: 'real' })
    expect(calls[0]?.url).toBe('/api/queue')
    expect(JSON.parse(calls[0]?.body ?? '{}')).toEqual({ name: 'Noa Levi', priority: 'real' })
    expect(res.ticket.id).toBe(1)
  })

  it('calculates stats from the line and history when there is no /stats', async () => {
    mockFetch({
      'GET /api/queue': { lines: [{ priority: 'online', tickets: [{ id: 9, name: 'A', priority: 'online', joined_at: 0 }] }, { priority: 'real', tickets: [] }], waiting: 1, capacity: 1000 },
      'GET /api/history': [
        { id: 1, name: 'B', priority: 'real', joined_at: 0, ended_at: 100, outcome: 'served', wait_seconds: 100 },
        { id: 2, name: 'C', priority: 'online', joined_at: 50, ended_at: 110 },
      ],
    })
    const stats = await createHttpClient('/api').stats()
    expect(stats).toMatchObject({ waiting: 1, served_total: 2, average_wait_seconds: 80 })
    expect(stats.lines.find((l) => l.priority === 'online')?.average_wait_seconds).toBe(60)
  })

  it('pages history in the browser, newest first', async () => {
    mockFetch({
      'GET /api/history': [1, 2, 3].map((i) => ({ id: i, name: `n${i}`, priority: 'real', joined_at: 0, ended_at: i * 10, outcome: 'served', wait_seconds: i * 10 })),
    })
    const page = await createHttpClient('/api').history({ limit: 2 })
    expect(page.total).toBe(3)
    expect(page.items.map((e) => e.id)).toEqual([3, 2])
  })

  it('reads the current API: lines as a list with SQLite rows, capacity from /settings', async () => {
    mockFetch({
      'GET /api/queue': [{ priority: 'normal', tickets: [[1, 7, 'Noa', 100, null], [2, 8, 'Dan', 110, null]] }, { priority: 'vip', tickets: null }],
      'GET /api/settings': { priorities: ['normal', 'vip'], max_capacity: 100 },
    })
    const snap = await createHttpClient('/api').snapshot()
    expect(snap.capacity).toBe(100)
    expect(snap.waiting).toBe(2)
    expect(snap.lines[0]?.tickets[1]).toEqual({ id: 8, name: 'Dan', priority: 'normal', joined_at: 110 })
    expect(snap.lines[1]?.tickets).toEqual([])
  })

  it('reads history rows as arrays and still shows stats when history fails', async () => {
    mockFetch({ 'GET /api/history': [[5, 3, 'Noa', 100, 160]] })
    const page = await createHttpClient('/api').history({})
    expect(page.items[0]).toMatchObject({ id: 3, name: 'Noa', wait_seconds: 60, outcome: 'served', priority: null })

    mockFetch({ 'GET /api/queue': [{ priority: 'normal', tickets: null }], 'GET /api/settings': { max_capacity: 100 } })
    const stats = await createHttpClient('/api').stats()
    expect(stats).toMatchObject({ waiting: 0, served_total: 0, average_wait_seconds: null })
  })
})
