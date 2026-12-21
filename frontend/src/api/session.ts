import type { LoginResponse } from './types'

/**
 * The staff session token, shared by the HTTP client (to send it) and the
 * UI (to show "signed in"). Kept in sessionStorage: it survives a reload
 * but not closing the tab, and the password itself is never stored.
 */
const KEY = 'qm.staff-session'
type Listener = () => void
const listeners = new Set<Listener>()

let current: LoginResponse | null = read()

function read(): LoginResponse | null {
  try {
    const raw = sessionStorage.getItem(KEY)
    return raw ? (JSON.parse(raw) as LoginResponse) : null
  } catch {
    return null
  }
}

function write(session: LoginResponse | null) {
  current = session
  try {
    if (session) sessionStorage.setItem(KEY, JSON.stringify(session))
    else sessionStorage.removeItem(KEY)
  } catch {
    // Storage unavailable: the session still lives in memory for this page.
  }
  listeners.forEach((l) => l())
}

export const staffSession = {
  /** The token if signed in and not expired, else null. */
  token(): string | null {
    if (!current) return null
    if (current.expires_at !== null && current.expires_at * 1000 <= Date.now()) {
      write(null)
      return null
    }
    return current.token
  },
  get(): LoginResponse | null {
    return current
  },
  set(session: LoginResponse) {
    write(session)
  },
  clear() {
    if (current) write(null)
  },
  subscribe(listener: Listener) {
    listeners.add(listener)
    return () => listeners.delete(listener)
  },
}
