import type { EpochSeconds } from '../api/types'

const numberFormat = new Intl.NumberFormat('en-US')

export function formatCount(n: number): string {
  return numberFormat.format(n)
}

/** Waiting time: "45 s", "4 min 10 s", "1 h 05 min". */
export function formatWait(seconds: number | null | undefined): string {
  if (seconds == null || !Number.isFinite(seconds)) return '—'
  const s = Math.max(0, Math.round(seconds))
  if (s < 60) return `${s} s`
  const minutes = Math.floor(s / 60)
  if (minutes < 60) {
    const rest = s % 60
    return rest ? `${minutes} min ${rest} s` : `${minutes} min`
  }
  const hours = Math.floor(minutes / 60)
  return `${hours} h ${String(minutes % 60).padStart(2, '0')} min`
}

/** Short wait for tight spaces: "45s", "4m", "1h 5m". */
export function formatWaitShort(seconds: number | null | undefined): string {
  if (seconds == null || !Number.isFinite(seconds)) return '—'
  const s = Math.max(0, Math.round(seconds))
  if (s < 60) return `${s}s`
  const minutes = Math.round(s / 60)
  if (minutes < 60) return `${minutes}m`
  return `${Math.floor(minutes / 60)}h ${minutes % 60}m`
}

const clock = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' })
const dayAndClock = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })

/** "09:42" today, "20 Dec, 17:05" otherwise. */
export function formatClock(epoch: EpochSeconds, now = Date.now()): string {
  const date = new Date(epoch * 1000)
  const sameDay = new Date(now).toDateString() === date.toDateString()
  return (sameDay ? clock : dayAndClock).format(date)
}

/** Seconds since an epoch timestamp, never negative (clock skew between browser and server). */
export function secondsSince(epoch: EpochSeconds, nowMs = Date.now()): number {
  return Math.max(0, nowMs / 1000 - epoch)
}

/** CSV with a header row; quotes every field so names with commas survive. */
export function toCsv(rows: Record<string, string | number | null | undefined>[]): string {
  const first = rows[0]
  if (!first) return ''
  const headers = Object.keys(first)
  const cell = (v: unknown) => `"${String(v ?? '').replaceAll('"', '""')}"`
  return [headers.map(cell).join(','), ...rows.map((r) => headers.map((h) => cell(r[h])).join(','))].join('\n')
}

export function downloadFile(filename: string, content: string, type = 'text/csv;charset=utf-8') {
  const url = URL.createObjectURL(new Blob([content], { type }))
  const a = Object.assign(document.createElement('a'), { href: url, download: filename })
  a.click()
  URL.revokeObjectURL(url)
}
