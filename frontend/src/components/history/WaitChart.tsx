import { clsx } from 'clsx'
import { useState } from 'react'
import type { HistoryEntry } from '../../api/types'
import { formatClock, formatWait, formatWaitShort } from '../../lib/format'
import { lineColor, lineLabel } from '../../lib/lines'

interface WaitChartProps {
  /** Served visits, oldest first. */
  entries: HistoryEntry[]
  priorities: string[]
  average: number | null
}

const HEIGHT = 160

/**
 * One bar per served customer: how long they waited. Bars are colored by
 * line (legend with per-line averages sits above it, on the page) and the
 * dashed rule is the recent average, so long waits and their line stand
 * out. The history table below is the accessible, exact version.
 */
export function WaitChart({ entries, priorities, average }: WaitChartProps) {
  const [hovered, setHovered] = useState<number | null>(null)
  const max = Math.max(...entries.map((e) => e.wait_seconds), average ?? 0, 60)
  const scale = (s: number) => (s / max) * (HEIGHT - 8)
  const active = hovered !== null ? entries[hovered] : undefined

  if (entries.length === 0) {
    return <p className="py-10 text-center text-sm text-ink-faint">Wait times appear here after the first person is served.</p>
  }

  return (
    <figure>
      <div className="mb-3 flex min-h-5 justify-end">
        <p className="text-right text-xs text-ink-soft" aria-live="polite">
          {active ? (
            <>
              <span className="font-medium text-ink tnum">#{active.id}</span> {active.name}, {lineLabel(active.priority)}:{' '}
              <span className="font-medium text-ink">waited {formatWait(active.wait_seconds)}</span>, called at {formatClock(active.ended_at)}
            </>
          ) : (
            'Hover a bar for details'
          )}
        </p>
      </div>

      <div className="relative" style={{ height: HEIGHT }} onMouseLeave={() => setHovered(null)}>
        {average !== null && (
          <div className="pointer-events-none absolute inset-x-0 z-10 border-t border-dashed border-ink-soft" style={{ bottom: scale(average) }}>
            <span className="absolute -top-2.5 right-0 bg-surface pl-1.5 text-xs text-ink-soft">avg {formatWaitShort(average)}</span>
          </div>
        )}
        <div className="flex h-full items-end gap-0.5 border-b border-rule-strong">
          {entries.map((e, i) => (
            <button
              key={`${e.id}-${e.ended_at}`}
              type="button"
              className="group flex h-full max-w-8 min-w-0 flex-1 items-end focus-visible:outline-offset-0"
              onMouseEnter={() => setHovered(i)}
              onFocus={() => setHovered(i)}
              onBlur={() => setHovered(null)}
              aria-label={`#${e.id} ${e.name}, waited ${formatWait(e.wait_seconds)}`}
            >
              <span
                className={clsx('block w-full rounded-t-[4px] transition-opacity', hovered !== null && hovered !== i && 'opacity-45')}
                style={{ height: Math.max(scale(e.wait_seconds), 2), background: lineColor(e.priority, priorities) }}
              />
            </button>
          ))}
        </div>
      </div>
      <figcaption className="mt-2 flex justify-between text-xs text-ink-faint">
        <span>{formatClock(entries[0]?.ended_at ?? 0)}</span>
        <span>Last {entries.length} served, oldest to newest</span>
        <span>{formatClock(entries.at(-1)?.ended_at ?? 0)}</span>
      </figcaption>
    </figure>
  )
}
