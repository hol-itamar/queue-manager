/**
 * Runtime configuration, read once from Vite env variables (VITE_*).
 * Vite inlines these at build time, so changing one in Vercel needs a redeploy.
 */
const env = import.meta.env

function trimSlash(url: string) {
  return url.replace(/\/+$/, '')
}

export const config = {
  /** e.g. "https://queue-api.onrender.com/api". Empty = same-origin "/api". */
  apiUrl: trimSlash(env.VITE_API_URL || '/api'),
  useMock: env.VITE_USE_MOCK === 'true',
  pollIntervalMs: Number(env.VITE_POLL_INTERVAL_MS) || 3000,

  /**
   * Optional backend features. Each one is off unless its variable is "true",
   * so the UI only offers what the API actually implements. Turn one on when
   * the matching endpoint exists (see docs/api-contract.md).
   */
  features: {
    /** POST /auth/login + bearer token on serve/remove. Off = anyone can call next. */
    staffLogin: env.VITE_FEATURE_STAFF_LOGIN === 'true',
    /** DELETE /queue/{id}: the "Remove from line" button. */
    removeFromLine: env.VITE_FEATURE_REMOVE === 'true',
    /** POST /queue/serve with {"priority"}: the "Serve from" line picker. */
    deskLineFilter: env.VITE_FEATURE_DESK_FILTER === 'true',
    /** GET /stats. Off = stats are calculated in the browser from the line and history. */
    statsEndpoint: env.VITE_FEATURE_STATS === 'true',
    /** POST /queue with a JSON body. Off = name and priority go in the query string. */
    joinJsonBody: env.VITE_FEATURE_JOIN_BODY === 'true',
  },
} as const
