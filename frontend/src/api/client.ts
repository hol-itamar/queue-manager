import { config } from '../config'
import { createHttpClient } from './httpClient'
import { createMockClient } from './mockClient'
import type {
  HistoryEntry,
  HistoryParams,
  Health,
  JoinRequest,
  JoinResponse,
  LoginResponse,
  Page,
  QueueSnapshot,
  ServeRequest,
  Settings,
  Stats,
} from './types'

/**
 * Everything the UI can ask of the backend.
 *
 * Components never call `fetch` directly; they go through this interface
 * (via the hooks in `hooks/queries.ts`). That gives us two implementations,
 * chosen by VITE_USE_MOCK: the real HTTP client, and an in-memory mock for
 * demos and tests. Changing backend routes only touches httpClient.ts.
 */
export interface QueueApi {
  health(): Promise<Health>
  settings(): Promise<Settings>
  /** Staff sign-in. Wrong password = ApiError 401. */
  login(password: string): Promise<LoginResponse>

  /** Everyone waiting right now, per line. */
  snapshot(): Promise<QueueSnapshot>
  join(body: JoinRequest): Promise<JoinResponse>
  /** Call the next person (staff only). Resolves null when nobody is waiting. */
  serveNext(body: ServeRequest): Promise<HistoryEntry | null>
  /** Remove someone from the line (staff only). Recorded as "abandoned". */
  leave(ticketId: number): Promise<HistoryEntry>

  history(params?: HistoryParams): Promise<Page<HistoryEntry>>
  stats(): Promise<Stats>
}

export const api: QueueApi = config.useMock ? createMockClient() : createHttpClient(config.apiUrl)
