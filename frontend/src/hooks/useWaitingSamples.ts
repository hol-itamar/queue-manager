import { useState } from 'react'

export const MAX_SAMPLES = 60

/**
 * Number of people waiting, sampled on every refresh while the screen is
 * open. Kept in the browser only: it's a "last few minutes" glance, not a
 * stored metric, so the backend doesn't need to track it.
 *
 * Uses React's "adjust state while rendering" pattern instead of an effect:
 * a new sample is recorded during the render that receives fresh data.
 */
export function useWaitingSamples(waiting: number | undefined, sampledAt: number): number[] {
  const [state, setState] = useState<{ at: number; values: number[] }>({ at: 0, values: [] })
  if (waiting !== undefined && sampledAt !== state.at) {
    setState({ at: sampledAt, values: [...state.values, waiting].slice(-MAX_SAMPLES) })
  }
  return state.values
}
