/**
 * Data contract between the frontend and the FastAPI backend
 * (see "API contract" in frontend/README.md).
 *
 * Field names are snake_case on purpose: they mirror the Pydantic models
 * 1:1, so no mapping layer is needed. Times are Unix epoch seconds
 * (what Python's time.time() returns), which also sidesteps SQLite's lack
 * of a native datetime type.
 */

/** Epoch seconds, may be fractional. */
export type EpochSeconds = number

/** Someone currently waiting in a line. */
export interface Ticket {
  id: number
  name: string
  /** Name of the priority line, e.g. "online". */
  priority: string
  joined_at: EpochSeconds
}

/** One priority line and the people in it, first in line first. */
export interface Line {
  priority: string
  tickets: Ticket[]
}

export interface QueueSnapshot {
  /** Ordered from highest priority (served first) to lowest. */
  lines: Line[]
  waiting: number
  capacity: number
}

export interface JoinRequest {
  name: string
  priority: string
}

export interface JoinResponse {
  ticket: Ticket
  /** 1-based place across all lines, counting higher-priority lines first. */
  position: number
  /** Average wait of the most recently served customers. null = no history yet. */
  average_wait_seconds: number | null
}

export interface ServeRequest {
  /** Serve only from this line (a desk dedicated to one line). Omit = highest priority first. */
  priority?: string
}

export type Outcome = 'served' | 'abandoned'

/** A finished visit: the person was served or left the line. */
export interface HistoryEntry {
  id: number
  name: string
  /** Optional: older history rows may not record it. */
  priority?: string | null
  joined_at: EpochSeconds
  ended_at: EpochSeconds
  outcome: Outcome
  wait_seconds: number
}

export interface Page<T> {
  items: T[]
  total: number
  limit: number
  offset: number
}

export interface HistoryParams {
  limit?: number
  offset?: number
  outcome?: Outcome
}

export interface LineStats {
  priority: string
  waiting: number
  average_wait_seconds: number | null
}

export interface Stats {
  waiting: number
  capacity: number
  served_total: number
  abandoned_total: number
  /** Average wait over the last `window` served customers. */
  average_wait_seconds: number | null
  window: number
  lines: LineStats[]
}

export interface Settings {
  /** Ordered: index 0 is served first. */
  priorities: string[]
  max_capacity: number
}

export interface Health {
  status: 'ok' | 'degraded' | string
  version?: string
}

export interface LoginRequest {
  password: string
}

/** A staff session. Send the token as `Authorization: Bearer <token>`. */
export interface LoginResponse {
  token: string
  /** When the token stops working. null = until the server restarts or revokes it. */
  expires_at: EpochSeconds | null
}
