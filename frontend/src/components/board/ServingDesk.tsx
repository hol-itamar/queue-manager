import { clsx } from 'clsx'
import { BellRing, LockKeyhole } from 'lucide-react'
import { useEffect, useEffectEvent, useId, useState } from 'react'
import { toast } from 'sonner'
import { ApiError } from '../../api/errors'
import type { HistoryEntry, QueueSnapshot, Ticket } from '../../api/types'
import { useHistory, useServeNext } from '../../hooks/queries'
import { useStaffAuth } from '../../hooks/staffAuthContext'
import { formatClock, formatWait } from '../../lib/format'
import { config } from '../../config'
import { lineFill, lineLabel } from '../../lib/lines'

interface ServingDeskProps {
  snapshot: QueueSnapshot | undefined
  priorities: string[]
}

/**
 * The service desk: who is being served now, and the button that calls the
 * next person. "Now serving" comes from history (the latest served visit),
 * so every open desk and a reload all show the same thing.
 */
export function ServingDesk({ snapshot, priorities }: ServingDeskProps) {
  const selectId = useId()
  const [deskLine, setDeskLine] = useState('') // '' = all lines, in priority order
  const serve = useServeNext()
  const { signedIn, requireStaff } = useStaffAuth()
  const latest = useHistory({ limit: 1, outcome: 'served' })

  const current = newest(serve.data ?? undefined, latest.data?.items[0])
  const nextUp = findNext(snapshot, deskLine)
  // Known empty: don't call. (Also spares a backend that can't answer "nobody waiting".)
  const nobodyWaiting = snapshot !== undefined && nextUp === undefined

  const serveAsStaff = () =>
    serve.mutate(
      { priority: deskLine || undefined },
      {
        onSuccess: (entry) => {
          if (!entry) toast.info(deskLine ? `Nobody is waiting in the ${lineLabel(deskLine)} line.` : 'Nobody is waiting.')
        },
        onError: (err) => {
          // Session expired on the server: sign in again, then retry.
          if (err instanceof ApiError && err.isUnauthorized) requireStaff(serveAsStaff, 'Your staff session ended. Sign in again to call the next person.')
        },
      },
    )

  const callNext = () => {
    if (serve.isPending || nobodyWaiting) return
    requireStaff(serveAsStaff, 'Sign in to call the next person.')
  }

  // Keyboard shortcut for staff: N calls the next person.
  const onShortcut = useEffectEvent(callNext)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key.toLowerCase() !== 'n' || e.metaKey || e.ctrlKey || e.altKey || e.repeat) return
      const target = e.target as HTMLElement | null
      if (target?.closest('input, textarea, select, [contenteditable], dialog[open]')) return
      e.preventDefault()
      onShortcut()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [])

  return (
    <section aria-label="Service desk" className="rounded-xl bg-ink p-5 text-white sm:p-6">
      <div aria-live="polite" aria-atomic="true">
        <p className="text-sm text-white/65">Now serving</p>
        {current ? (
          <>
            <p key={current.id} className="ticket-in mt-1 text-7xl leading-none font-semibold tracking-tight tnum sm:text-8xl">
              #{current.id}
            </p>
            <p className="mt-3 text-xl font-medium">{current.name}</p>
            <p className="mt-1 flex flex-wrap items-center gap-x-1.5 text-sm text-white/65">
              <span aria-hidden className={clsx('size-2 rounded-full', lineFill(current.priority, priorities))} />
              {lineLabel(current.priority)} line, waited {formatWait(current.wait_seconds)}, called at {formatClock(current.ended_at)}
            </p>
          </>
        ) : (
          <>
            <p className="mt-1 text-7xl leading-none font-semibold text-white/25 sm:text-8xl">—</p>
            <p className="mt-3 text-white/65">{latest.isPending ? 'Loading…' : 'Nobody has been called yet.'}</p>
          </>
        )}
      </div>

      <div className="mt-6 flex flex-wrap items-end gap-3">
        <button
          type="button"
          onClick={callNext}
          disabled={serve.isPending || nobodyWaiting}
          aria-keyshortcuts="N"
          className="inline-flex h-12 items-center gap-2.5 rounded-lg bg-white px-5 text-base font-semibold text-ink transition-colors hover:bg-[#e8ecf5] disabled:opacity-60"
        >
          {signedIn ? (
            <BellRing className={clsx('size-5', serve.isPending && 'animate-pulse')} aria-hidden />
          ) : (
            <LockKeyhole className="size-5" aria-hidden />
          )}
          Call next
        </button>
        {config.features.deskLineFilter && (
        <div className="flex flex-col gap-1">
          <label htmlFor={selectId} className="text-xs text-white/65">
            Serve from
          </label>
          <select
            id={selectId}
            value={deskLine}
            onChange={(e) => setDeskLine(e.target.value)}
            className="h-12 rounded-lg border border-white/20 bg-white/5 px-3 text-sm text-white focus:border-white/60 focus:outline-none [&>option]:text-ink"
          >
            <option value="">All lines, by priority</option>
            {priorities.map((p) => (
              <option key={p} value={p}>
                {lineLabel(p)} line only
              </option>
            ))}
          </select>
        </div>
        )}
      </div>

      <p className="mt-4 text-sm text-white/65">
        {nextUp ? (
          <>
            Next up: <span className="font-medium text-white tnum">#{nextUp.id}</span> {nextUp.name}, {lineLabel(nextUp.priority)} line.
          </>
        ) : (
          'Nobody is waiting.'
        )}
        <span className="hidden sm:inline"> Shortcut: press N.</span>
      </p>
      {config.features.staffLogin && !signedIn && <p className="mt-1 text-sm text-white/65">Calling and removing people needs the staff password.</p>}
    </section>
  )
}

function newest(a: HistoryEntry | undefined, b: HistoryEntry | undefined) {
  if (!a) return b
  if (!b) return a
  return a.ended_at >= b.ended_at ? a : b
}

function findNext(snapshot: QueueSnapshot | undefined, deskLine: string): Ticket | undefined {
  if (!snapshot) return undefined
  const lines = deskLine ? snapshot.lines.filter((l) => l.priority === deskLine) : snapshot.lines
  return lines.find((l) => l.tickets.length > 0)?.tickets[0]
}
