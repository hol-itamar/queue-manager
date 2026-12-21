import { describe, expect, it } from 'vitest'
import { ApiError } from './errors'
import { createMockClient } from './mockClient'

// The mock is the executable version of the API contract: these tests pin
// the rules the real backend is expected to follow.
async function setup(overrides: { max_capacity?: number; signIn?: boolean } = {}) {
  let clock = 1_000_000
  let token: string | null = null
  const api = createMockClient({
    latency: [0, 0],
    seed: false,
    simulateArrivals: false,
    settings: { priorities: ['online', 'real'], max_capacity: overrides.max_capacity ?? 1000 },
    now: () => clock,
    averageWindow: 3,
    staffPassword: 'secret',
    requireStaffLogin: true,
    getToken: () => token,
    onUnauthorized: () => (token = null),
  })
  if (overrides.signIn ?? true) token = (await api.login('secret')).token
  return { api, tick: (s: number) => (clock += s) }
}

describe('mock queue backend', () => {
  it('serves higher-priority lines first, first-come-first-served inside a line', async () => {
    const { api, tick } = await setup()
    await api.join({ name: 'A', priority: 'real' })
    tick(1)
    await api.join({ name: 'B', priority: 'online' })
    tick(1)
    await api.join({ name: 'C', priority: 'real' })

    const order = [await api.serveNext({}), await api.serveNext({}), await api.serveNext({})].map((e) => e?.name)
    expect(order).toEqual(['B', 'A', 'C'])
    expect(await api.serveNext({})).toBeNull()
  })

  it('reports position across lines when joining', async () => {
    const { api } = await setup()
    await api.join({ name: 'A', priority: 'online' })
    await api.join({ name: 'B', priority: 'online' })
    const res = await api.join({ name: 'C', priority: 'real' })
    expect(res.position).toBe(3)
    const vip = await api.join({ name: 'D', priority: 'online' })
    expect(vip.position).toBe(3)
  })

  it('a desk dedicated to one line only serves that line', async () => {
    const { api } = await setup()
    await api.join({ name: 'A', priority: 'online' })
    await api.join({ name: 'B', priority: 'real' })
    const served = await api.serveNext({ priority: 'real' })
    expect(served?.name).toBe('B')
  })

  it('rejects joins when the line is full', async () => {
    const { api } = await setup({ max_capacity: 1 })
    await api.join({ name: 'A', priority: 'real' })
    await expect(api.join({ name: 'B', priority: 'real' })).rejects.toMatchObject({ status: 409 })
  })

  it('rejects unknown lines and empty names with 422', async () => {
    const { api } = await setup()
    await expect(api.join({ name: 'A', priority: 'vip' })).rejects.toBeInstanceOf(ApiError)
    await expect(api.join({ name: '   ', priority: 'real' })).rejects.toMatchObject({ status: 422 })
  })

  it('records waiting time and averages the last N served only', async () => {
    const { api, tick } = await setup()
    for (const wait of [10, 20, 30, 40]) {
      await api.join({ name: `w${wait}`, priority: 'real' })
      tick(wait)
      await api.serveNext({})
    }
    const stats = await api.stats()
    expect(stats.served_total).toBe(4)
    expect(stats.average_wait_seconds).toBe(30) // last 3: 20, 30, 40
  })

  it('leaving the line is recorded as abandoned and excluded from the average', async () => {
    const { api, tick } = await setup()
    const { ticket } = await api.join({ name: 'A', priority: 'real' })
    tick(50)
    const entry = await api.leave(ticket.id)
    expect(entry).toMatchObject({ outcome: 'abandoned', wait_seconds: 50 })
    const stats = await api.stats()
    expect(stats.abandoned_total).toBe(1)
    expect(stats.average_wait_seconds).toBeNull()
    await expect(api.leave(ticket.id)).rejects.toMatchObject({ status: 404 })
  })

  it('pages history newest first and filters by outcome', async () => {
    const { api } = await setup()
    for (const name of ['A', 'B', 'C']) await api.join({ name, priority: 'real' })
    await api.serveNext({})
    await api.serveNext({})
    const snap = await api.snapshot()
    await api.leave(snap.lines[1]!.tickets[0]!.id)

    const page = await api.history({ limit: 2 })
    expect(page.total).toBe(3)
    expect(page.items.map((e) => e.name)).toEqual(['C', 'B'])
    const served = await api.history({ outcome: 'served' })
    expect(served.items.every((e) => e.outcome === 'served')).toBe(true)
  })

  it('only signed-in staff can call next or remove people; customers can still join', async () => {
    const { api } = await setup({ signIn: false })
    const { ticket } = await api.join({ name: 'A', priority: 'real' })
    await expect(api.serveNext({})).rejects.toMatchObject({ status: 401 })
    await expect(api.leave(ticket.id)).rejects.toMatchObject({ status: 401 })
    await expect(api.login('wrong')).rejects.toMatchObject({ status: 401 })
  })
})
