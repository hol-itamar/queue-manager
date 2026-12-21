import { useState } from 'react'
import { toast } from 'sonner'
import type { Ticket } from '../api/types'
import { ApiError, errorMessage } from '../api/errors'
import { CapacityMeter } from '../components/board/CapacityMeter'
import { LineColumn } from '../components/board/LineColumn'
import { ServingDesk } from '../components/board/ServingDesk'
import { WaitingTrend } from '../components/board/WaitingTrend'
import { ConfirmDialog } from '../components/ui/ConfirmDialog'
import { Skeleton, StateMessage } from '../components/ui/StateMessage'
import { useLeave, useSettings, useSnapshot, useStats } from '../hooks/queries'
import { useStaffAuth } from '../hooks/staffAuthContext'
import { useWaitingSamples } from '../hooks/useWaitingSamples'
import { config } from '../config'
import { formatWait } from '../lib/format'
import { lineLabel } from '../lib/lines'
import { useNow } from '../lib/useNow'

export function BoardPage() {
  const settings = useSettings()
  const snapshot = useSnapshot()
  const stats = useStats()
  const leave = useLeave()
  const now = useNow()
  const [toRemove, setToRemove] = useState<Ticket | null>(null)
  const { requireStaff } = useStaffAuth()
  const samples = useWaitingSamples(snapshot.data?.waiting, snapshot.dataUpdatedAt)

  // Line order comes from settings; fall back to the snapshot's own order.
  const priorities = settings.data?.priorities ?? snapshot.data?.lines.map((l) => l.priority) ?? []

  // Staff check happens before the confirm step, so the two dialogs never stack.
  const askToRemove = (ticket: Ticket) => requireStaff(() => setToRemove(ticket), 'Sign in to remove someone from the line.')

  const confirmRemove = () => {
    if (!toRemove) return
    const ticket = toRemove
    leave.mutate(ticket.id, {
      onSuccess: (entry) => {
        toast.success(`Removed #${entry.id} ${entry.name} from the line`)
        setToRemove(null)
      },
      onError: (err) => {
        if (err instanceof ApiError && err.isUnauthorized) {
          setToRemove(null)
          requireStaff(() => setToRemove(ticket), 'Your staff session ended. Sign in again.')
        }
      },
    })
  }

  // Everyone in higher-priority lines goes first, so places continue across lines.
  const lines = snapshot.data?.lines ?? []
  const offsets = lines.map((_, i) => lines.slice(0, i).reduce((sum, l) => sum + l.tickets.length, 0))

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">Line board</h1>
          <p className="mt-1 text-ink-soft">Call people in priority order and see who's waiting.</p>
        </div>
        {snapshot.data && <CapacityMeter snapshot={snapshot.data} priorities={priorities} />}
      </div>

      {snapshot.isError && !snapshot.data ? (
        <StateMessage tone="error" title="Couldn't load the line">
          {errorMessage(snapshot.error)}
        </StateMessage>
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
          <div className="space-y-4">
            <ServingDesk snapshot={snapshot.data} priorities={priorities} />
            <div className="flex items-center justify-between gap-6 rounded-xl border border-rule bg-surface px-5 py-4">
              <div>
                <p className="text-sm text-ink-soft">Recent average wait</p>
                <p className="mt-0.5 text-xl font-semibold tnum">{formatWait(stats.data?.average_wait_seconds)}</p>
                <p className="text-xs text-ink-faint">{stats.data ? `Last ${stats.data.window} people served` : '\u00a0'}</p>
              </div>
              <div className="w-40 text-right sm:w-56">
                <WaitingTrend values={samples} className="h-11 w-full" />
                <p className="mt-1 text-xs text-ink-faint">Waiting, since you opened this page</p>
              </div>
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {snapshot.isPending
              ? priorities.concat(priorities.length ? [] : ['a', 'b']).map((p) => <Skeleton key={p} className="h-64 rounded-xl" />)
              : lines.map((line, i) => (
                  <LineColumn
                    key={line.priority}
                    line={line}
                    priorities={priorities}
                    placeOffset={offsets[i] ?? 0}
                    averageWait={stats.data?.lines.find((l) => l.priority === line.priority)?.average_wait_seconds}
                    now={now}
                    onRemove={config.features.removeFromLine ? askToRemove : undefined}
                  />
                ))}
          </div>
        </div>
      )}

      <ConfirmDialog
        open={toRemove !== null}
        onClose={() => setToRemove(null)}
        onConfirm={confirmRemove}
        loading={leave.isPending}
        title="Remove from the line?"
        confirmLabel="Remove"
      >
        {toRemove && (
          <p>
            <span className="font-medium text-ink">
              #{toRemove.id} {toRemove.name}
            </span>{' '}
            will leave the {lineLabel(toRemove.priority)} line. History records it as "Left the line".
          </p>
        )}
      </ConfirmDialog>
    </div>
  )
}
