import type { HistoryEntry, QueueSnapshot, Stats } from '../api/types'

/**
 * Stats from data the frontend already has: the current line and recent
 * history. Used when the backend has no GET /stats. Same rules as the
 * contract: averages count served visits only, over the last `window`.
 *
 * `history` is newest first. Totals only cover the history that was
 * fetched (up to the history page limit).
 */
export function computeStats(snapshot: QueueSnapshot, history: HistoryEntry[], window = 10): Stats {
  const served = history.filter((e) => e.outcome === 'served')
  const average = (entries: HistoryEntry[]) => {
    const recent = entries.slice(0, window)
    return recent.length ? recent.reduce((sum, e) => sum + e.wait_seconds, 0) / recent.length : null
  }
  return {
    waiting: snapshot.waiting,
    capacity: snapshot.capacity,
    served_total: served.length,
    abandoned_total: history.length - served.length,
    average_wait_seconds: average(served),
    window,
    lines: snapshot.lines.map((line) => ({
      priority: line.priority,
      waiting: line.tickets.length,
      average_wait_seconds: average(served.filter((e) => e.priority === line.priority)),
    })),
  }
}
