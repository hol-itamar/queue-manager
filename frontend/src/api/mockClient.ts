import type { QueueApi } from './client'
import { ApiError } from './errors'
import { config } from '../config'
import { staffSession } from './session'
import type { HistoryEntry, Line, Outcome, Settings, Ticket } from './types'

/**
 * In-memory fake backend that follows the same rules as Service.py:
 * ordered priority lines, first-in-first-out inside a line, a capacity
 * limit, history of served/abandoned visits, and the average wait of the
 * last N served customers.
 *
 * Used for demos (VITE_USE_MOCK=true) and in tests. Data lives in the tab
 * and resets on reload.
 */

export interface MockOptions {
  /** Simulated network delay range in ms. [0, 0] in tests. */
  latency?: [number, number]
  seed?: boolean
  /** Make a new customer walk in now and then, so the demo board moves on its own. */
  simulateArrivals?: boolean
  settings?: Settings
  /** Clock in epoch seconds (injectable for tests). */
  now?: () => number
  /** How many recent served customers the average wait is computed from. */
  averageWindow?: number
  /** Staff password for serving and removing. */
  staffPassword?: string
  /** Whether serving/removing need a staff token (mirrors VITE_FEATURE_STAFF_LOGIN). */
  requireStaffLogin?: boolean
  /** Where the "Authorization header" comes from. Defaults to the app's staff session. */
  getToken?: () => string | null
  /** Called on a rejected token, like the HTTP client forgetting it on a 401. */
  onUnauthorized?: () => void
}

const NAMES = [
  'Noa Levi', 'Yossi Cohen', 'Maya Mizrahi', 'Daniel Peretz', 'Tamar Biton', 'Omer Friedman',
  'Shira Azoulay', 'Eitan Katz', 'Lior Ben-David', 'Yael Shapiro', 'Amit Golan', 'Roni Avraham',
  'Itai Dahan', 'Michal Sasson', 'Ariel Malka', 'Hila Barak', 'Gal Ohana', 'Nir Segal',
]

export function createMockClient(options: MockOptions = {}): QueueApi {
  const {
    latency = [80, 220],
    seed = true,
    simulateArrivals = true,
    settings = { priorities: ['online', 'real'], max_capacity: 1000 },
    now = () => Date.now() / 1000,
    averageWindow = 10,
    staffPassword = 'staff',
    requireStaffLogin = config.features.staffLogin,
    getToken = () => staffSession.token(),
    onUnauthorized = () => staffSession.clear(),
  } = options

  const lines = new Map<string, Ticket[]>(settings.priorities.map((p) => [p, []]))
  const history: HistoryEntry[] = [] // oldest first
  let serial = 0
  const sessions = new Map<string, number>() // token -> expires_at (epoch s)
  const SESSION_SECONDS = 8 * 3600

  function requireStaff(action: string) {
    if (!requireStaffLogin) return
    const token = getToken()
    const expires = token ? sessions.get(token) : undefined
    if (!token || expires === undefined || expires <= now()) {
      if (token) onUnauthorized()
      throw new ApiError(401, `Sign in as staff to ${action}.`)
    }
  }

  async function respond<T>(fn: () => T): Promise<T> {
    const [min, max] = latency
    if (max > 0) await new Promise((r) => setTimeout(r, min + Math.random() * (max - min)))
    return structuredClone(fn())
  }

  const waitingCount = () => [...lines.values()].reduce((sum, tickets) => sum + tickets.length, 0)

  function averageWait(entries: HistoryEntry[]): number | null {
    const recent = entries.filter((e) => e.outcome === 'served').slice(-averageWindow)
    if (recent.length === 0) return null
    return recent.reduce((sum, e) => sum + e.wait_seconds, 0) / recent.length
  }

  function addTicket(name: string, priority: string, joinedAt = now()): Ticket {
    const line = lines.get(priority)
    if (!line) throw new ApiError(422, `priority: unknown line '${priority}'. Use one of: ${settings.priorities.join(', ')}`)
    if (waitingCount() >= settings.max_capacity) {
      throw new ApiError(409, `The line is full (${settings.max_capacity} people). Try again later.`)
    }
    const ticket: Ticket = { id: ++serial, name, priority, joined_at: joinedAt }
    line.push(ticket)
    return ticket
  }

  function removeTicket(id: number): Ticket | undefined {
    for (const line of lines.values()) {
      const index = line.findIndex((t) => t.id === id)
      if (index >= 0) return line.splice(index, 1)[0]
    }
    return undefined
  }

  function finish(ticket: Ticket, outcome: Outcome, endedAt = now()): HistoryEntry {
    const entry: HistoryEntry = {
      id: ticket.id,
      name: ticket.name,
      priority: ticket.priority,
      joined_at: ticket.joined_at,
      ended_at: endedAt,
      outcome,
      wait_seconds: Math.max(0, endedAt - ticket.joined_at),
    }
    history.push(entry)
    return entry
  }

  /** Place across all lines: everyone in higher-priority lines is ahead of you. */
  function positionOf(ticket: Ticket): number {
    let ahead = 0
    for (const priority of settings.priorities) {
      const line = lines.get(priority) ?? []
      if (priority === ticket.priority) return ahead + line.findIndex((t) => t.id === ticket.id) + 1
      ahead += line.length
    }
    return ahead
  }

  // Demo data: a morning that has been going for about two hours.
  if (seed) {
    const t = now()
    const first = settings.priorities[0] ?? 'normal'
    const last = settings.priorities.at(-1) ?? first
    let rand = 7 // small deterministic generator: same demo data on every load
    const next = () => (rand = (rand * 48271) % 2147483647) / 2147483647
    for (let i = 0; i < 26; i++) {
      const joined = t - 7200 + i * 260
      const ticket = addTicket(NAMES[i % NAMES.length] ?? 'Guest', i % 3 === 0 ? first : last, joined)
      removeTicket(ticket.id)
      finish(ticket, i % 9 === 4 ? 'abandoned' : 'served', joined + 75 + Math.round(next() * next() * 600 + next() * 120))
    }
    const waitingNow: [string, number][] = [
      [first, 840], [last, 760], [last, 610], [first, 380], [last, 300], [last, 170], [first, 95], [last, 40],
    ]
    waitingNow.forEach(([priority, ago], i) => addTicket(NAMES[(i + 9) % NAMES.length] ?? 'Guest', priority, t - ago))
  }

  if (simulateArrivals && typeof window !== 'undefined') {
    window.setInterval(() => {
      if (waitingCount() >= 12 || Math.random() < 0.4) return
      const name = NAMES[Math.floor(Math.random() * NAMES.length)] ?? 'Guest'
      const priority = (Math.random() < 0.35 ? settings.priorities[0] : settings.priorities.at(-1)) ?? 'normal'
      addTicket(name, priority)
    }, 9000)
  }

  return {
    health: () => respond(() => ({ status: 'ok', version: 'mock' })),
    settings: () => respond(() => settings),

    login: (password) =>
      respond(() => {
        if (password !== staffPassword) throw new ApiError(401, 'Wrong password.')
        const token = crypto.randomUUID()
        const expires_at = now() + SESSION_SECONDS
        sessions.set(token, expires_at)
        return { token, expires_at }
      }),

    snapshot: () =>
      respond(() => {
        const out: Line[] = settings.priorities.map((priority) => ({ priority, tickets: lines.get(priority) ?? [] }))
        return { lines: out, waiting: waitingCount(), capacity: settings.max_capacity }
      }),

    join: (body) =>
      respond(() => {
        const name = body.name.trim()
        if (!name) throw new ApiError(422, 'name: enter a name')
        if (name.length > 60) throw new ApiError(422, 'name: use 60 characters or fewer')
        const ticket = addTicket(name, body.priority)
        return { ticket, position: positionOf(ticket), average_wait_seconds: averageWait(history) }
      }),

    serveNext: (body) =>
      respond(() => {
        requireStaff('call the next person')
        if (body.priority && !lines.has(body.priority)) throw new ApiError(422, `priority: unknown line '${body.priority}'`)
        const order = body.priority ? [body.priority] : settings.priorities
        for (const priority of order) {
          const next = lines.get(priority)?.shift()
          if (next) return finish(next, 'served')
        }
        return null
      }),

    leave: (ticketId) =>
      respond(() => {
        requireStaff('remove someone from the line')
        const ticket = removeTicket(ticketId)
        if (!ticket) throw new ApiError(404, `Ticket #${ticketId} is not in the line`)
        return finish(ticket, 'abandoned')
      }),

    history: (params = {}) =>
      respond(() => {
        const limit = Math.min(params.limit ?? 50, 200)
        const offset = params.offset ?? 0
        const filtered = history.filter((e) => !params.outcome || e.outcome === params.outcome).reverse()
        return { items: filtered.slice(offset, offset + limit), total: filtered.length, limit, offset }
      }),

    stats: () =>
      respond(() => ({
        waiting: waitingCount(),
        capacity: settings.max_capacity,
        served_total: history.filter((e) => e.outcome === 'served').length,
        abandoned_total: history.filter((e) => e.outcome === 'abandoned').length,
        average_wait_seconds: averageWait(history),
        window: averageWindow,
        lines: settings.priorities.map((priority) => ({
          priority,
          waiting: lines.get(priority)?.length ?? 0,
          average_wait_seconds: averageWait(history.filter((e) => e.priority === priority)),
        })),
      })),
  }
}
