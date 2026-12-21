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
} as const
