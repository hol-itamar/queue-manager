import { clsx } from 'clsx'
import type { QueueSnapshot } from '../../api/types'
import { formatCount } from '../../lib/format'
import { lineFill, lineLabel } from '../../lib/lines'

/**
 * How full the line is against the capacity limit, split by priority line.
 * The bar is drawn to scale, so with a large capacity it stays thin on
 * purpose; the text carries the exact numbers.
 */
export function CapacityMeter({ snapshot, priorities }: { snapshot: QueueSnapshot; priorities: string[] }) {
  const { waiting, capacity } = snapshot
  const ratio = capacity > 0 ? waiting / capacity : 0
  const nearlyFull = ratio >= 0.9

  return (
    <div className="flex w-full flex-col gap-1.5 sm:w-64">
      <div className="flex items-baseline justify-between gap-3 text-[0.8125rem]">
        <span className={clsx('font-medium', nearlyFull ? 'text-abandoned-ink' : 'text-ink')}>
          {formatCount(waiting)} waiting
        </span>
        <span className="text-ink-faint tnum">limit {formatCount(capacity)}</span>
      </div>
      <div
        role="meter"
        aria-label="People waiting compared with the limit"
        aria-valuemin={0}
        aria-valuemax={capacity}
        aria-valuenow={waiting}
        className="flex h-2 w-full gap-0.5 overflow-hidden rounded-full bg-rule"
      >
        {snapshot.lines.map((line) =>
          line.tickets.length > 0 ? (
            <span
              key={line.priority}
              title={`${lineLabel(line.priority)}: ${line.tickets.length}`}
              className={clsx('h-full first:rounded-l-full', lineFill(line.priority, priorities))}
              style={{ width: `${Math.max((line.tickets.length / capacity) * 100, 0.8)}%` }}
            />
          ) : null,
        )}
      </div>
    </div>
  )
}
