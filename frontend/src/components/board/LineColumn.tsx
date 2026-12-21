import { clsx } from 'clsx'
import { UserMinus } from 'lucide-react'
import type { Line, Ticket } from '../../api/types'
import { formatClock, formatWaitShort, secondsSince } from '../../lib/format'
import { lineFill, lineLabel } from '../../lib/lines'

interface LineColumnProps {
  line: Line
  priorities: string[]
  /** People in higher-priority lines: they all go first. */
  placeOffset: number
  averageWait: number | null | undefined
  now: number
  /** Omit to hide the remove button (backend has no remove endpoint). */
  onRemove?: (ticket: Ticket) => void
}

export function LineColumn({ line, priorities, placeOffset, averageWait, now, onRemove }: LineColumnProps) {
  const rank = priorities.indexOf(line.priority)
  const headingId = `line-${line.priority}`

  return (
    <section aria-labelledby={headingId} className="flex min-w-0 flex-col rounded-xl border border-rule bg-surface">
      <header className="flex items-start justify-between gap-3 border-b border-rule px-4 py-3">
        <div className="min-w-0">
          <h2 id={headingId} className="flex items-center gap-2 font-semibold">
            <span aria-hidden className={clsx('size-2.5 rounded-full', lineFill(line.priority, priorities))} />
            {lineLabel(line.priority)}
          </h2>
          <p className="mt-0.5 text-xs text-ink-faint">
            {priorities.length > 1 && (rank === 0 ? 'Served first. ' : `Served after ${lineLabel(priorities[rank - 1])}. `)}
            Recent average wait {formatWaitShort(averageWait)}
          </p>
        </div>
        <span className="text-2xl leading-none font-semibold tnum" aria-label={`${line.tickets.length} waiting`}>
          {line.tickets.length}
        </span>
      </header>

      {line.tickets.length === 0 ? (
        <p className="px-4 py-6 text-sm text-ink-faint">Nobody in this line.</p>
      ) : (
        <ol className="divide-y divide-rule">
          {line.tickets.map((ticket, i) => {
            const waited = secondsSince(ticket.joined_at, now)
            return (
              <li key={ticket.id} className="group flex items-center gap-3 px-4 py-2.5">
                <span
                  className="w-7 shrink-0 text-right text-xs text-ink-faint tnum"
                  title="Place in the overall order"
                  aria-label={`Place ${placeOffset + i + 1}`}
                >
                  {placeOffset + i + 1}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-medium">
                    <span className="mr-1.5 text-ink-soft tnum">#{ticket.id}</span>
                    {ticket.name}
                  </p>
                  <p className="text-xs text-ink-faint">Joined {formatClock(ticket.joined_at, now)}</p>
                </div>
                <span
                  className={clsx('text-sm tnum', averageWait && waited > averageWait * 1.5 ? 'font-medium text-abandoned-ink' : 'text-ink-soft')}
                  title="Waiting so far"
                >
                  {formatWaitShort(waited)}
                </span>
                {onRemove && (
                <button
                  type="button"
                  onClick={() => onRemove(ticket)}
                  className="rounded-md p-1.5 text-ink-faint transition-colors hover:bg-abandoned/10 hover:text-abandoned-ink sm:opacity-0 sm:group-focus-within:opacity-100 sm:group-hover:opacity-100"
                  aria-label={`Remove ${ticket.name} from the line`}
                  title="Remove from the line"
                >
                  <UserMinus className="size-4" />
                </button>
                )}
              </li>
            )
          })}
        </ol>
      )}
    </section>
  )
}
