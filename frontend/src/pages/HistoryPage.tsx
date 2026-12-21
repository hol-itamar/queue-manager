import { clsx } from 'clsx'
import { Download } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { api } from '../api/client'
import { errorMessage } from '../api/errors'
import type { Outcome } from '../api/types'
import { PriorityTag } from '../components/board/PriorityTag'
import { WaitChart } from '../components/history/WaitChart'
import { Button } from '../components/ui/Button'
import { Skeleton, StateMessage } from '../components/ui/StateMessage'
import { useHistory, useSettings, useStats } from '../hooks/queries'
import { downloadFile, formatClock, formatCount, formatWait, toCsv } from '../lib/format'

const PAGE_SIZE = 25
const FILTERS: { value: Outcome | undefined; label: string }[] = [
  { value: undefined, label: 'All' },
  { value: 'served', label: 'Served' },
  { value: 'abandoned', label: 'Left the line' },
]

export function HistoryPage() {
  const settings = useSettings()
  const stats = useStats()
  const [outcome, setOutcome] = useState<Outcome | undefined>(undefined)
  const [page, setPage] = useState(0)
  const [exporting, setExporting] = useState(false)

  const history = useHistory({ limit: PAGE_SIZE, offset: page * PAGE_SIZE, outcome })
  const recentServed = useHistory({ limit: 40, outcome: 'served' })
  const priorities = settings.data?.priorities ?? []
  const total = history.data?.total ?? 0
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE))

  const exportCsv = async () => {
    setExporting(true)
    try {
      const all = await api.history({ limit: 200, outcome })
      const rows = all.items.map((e) => ({
        ticket: e.id,
        name: e.name,
        line: e.priority ?? '',
        outcome: e.outcome,
        joined_at: new Date(e.joined_at * 1000).toISOString(),
        ended_at: new Date(e.ended_at * 1000).toISOString(),
        wait_seconds: Math.round(e.wait_seconds),
      }))
      downloadFile(`queue-history-${new Date().toISOString().slice(0, 10)}.csv`, toCsv(rows))
    } catch (err) {
      toast.error(errorMessage(err))
    } finally {
      setExporting(false)
    }
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">History and stats</h1>
        <p className="mt-1 text-ink-soft">How long people waited, and who was served or left.</p>
      </div>

      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-rule bg-rule sm:grid-cols-4">
        <Stat label="Waiting now" value={stats.data && formatCount(stats.data.waiting)} />
        <Stat label="Served" value={stats.data && formatCount(stats.data.served_total)} />
        <Stat label="Left the line" value={stats.data && formatCount(stats.data.abandoned_total)} />
        <Stat
          label="Recent average wait"
          value={stats.data && formatWait(stats.data.average_wait_seconds)}
          note={stats.data && `Last ${stats.data.window} served`}
        />
      </dl>

      <section className="rounded-xl border border-rule bg-surface p-5">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="font-semibold">Wait time per person served</h2>
          {stats.data && stats.data.lines.length > 1 && (
            <ul aria-label="Legend" className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-ink-soft">
              {stats.data.lines.map((l) => (
                <li key={l.priority}>
                  <PriorityTag priority={l.priority} className="font-medium text-ink" />, average {formatWait(l.average_wait_seconds)}
                </li>
              ))}
            </ul>
          )}
        </div>
        {recentServed.data ? (
          <WaitChart entries={[...recentServed.data.items].reverse()} priorities={priorities} average={stats.data?.average_wait_seconds ?? null} />
        ) : (
          <Skeleton className="h-52" />
        )}
      </section>

      <section>
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <div role="tablist" aria-label="Filter by outcome" className="inline-flex rounded-lg border border-rule-strong bg-surface p-0.5">
            {FILTERS.map((f) => (
              <button
                key={f.label}
                role="tab"
                type="button"
                aria-selected={outcome === f.value}
                onClick={() => {
                  setOutcome(f.value)
                  setPage(0)
                }}
                className={clsx(
                  'rounded-md px-3 py-1.5 text-sm transition-colors',
                  outcome === f.value ? 'bg-ink font-medium text-white' : 'text-ink-soft hover:text-ink',
                )}
              >
                {f.label}
              </button>
            ))}
          </div>
          <Button size="sm" icon={<Download className="size-4" />} onClick={exportCsv} loading={exporting} disabled={total === 0}>
            Export CSV
          </Button>
        </div>

        {history.isError ? (
          <StateMessage tone="error" title="Couldn't load history">
            {errorMessage(history.error)}
          </StateMessage>
        ) : history.data && history.data.items.length === 0 ? (
          <StateMessage title="No visits yet">People show up here once they're served or leave the line.</StateMessage>
        ) : (
          <div className="overflow-x-auto rounded-xl border border-rule bg-surface">
            <table className="w-full min-w-[40rem] text-left text-sm">
              <thead className="border-b border-rule text-[0.8125rem] text-ink-soft">
                <tr>
                  <th className="px-4 py-2.5 font-medium">Ticket</th>
                  <th className="px-4 py-2.5 font-medium">Name</th>
                  <th className="px-4 py-2.5 font-medium">Line</th>
                  <th className="px-4 py-2.5 font-medium">Joined</th>
                  <th className="px-4 py-2.5 font-medium">Ended</th>
                  <th className="px-4 py-2.5 text-right font-medium">Waited</th>
                  <th className="px-4 py-2.5 font-medium">Outcome</th>
                </tr>
              </thead>
              <tbody className={clsx('divide-y divide-rule', history.isPlaceholderData && 'opacity-60')}>
                {history.data
                  ? history.data.items.map((e) => (
                      <tr key={`${e.id}-${e.ended_at}`} className="hover:bg-paper/60">
                        <td className="px-4 py-2.5 font-medium tnum">#{e.id}</td>
                        <td className="max-w-48 truncate px-4 py-2.5">{e.name}</td>
                        <td className="px-4 py-2.5">
                          <PriorityTag priority={e.priority} />
                        </td>
                        <td className="px-4 py-2.5 text-ink-soft tnum">{formatClock(e.joined_at)}</td>
                        <td className="px-4 py-2.5 text-ink-soft tnum">{formatClock(e.ended_at)}</td>
                        <td className="px-4 py-2.5 text-right tnum">{formatWait(e.wait_seconds)}</td>
                        <td className="px-4 py-2.5">
                          <span className={clsx('inline-flex items-center gap-1.5', e.outcome === 'served' ? 'text-served-ink' : 'text-abandoned-ink')}>
                            <span aria-hidden className={clsx('size-1.5 rounded-full', e.outcome === 'served' ? 'bg-served' : 'bg-abandoned')} />
                            {e.outcome === 'served' ? 'Served' : 'Left the line'}
                          </span>
                        </td>
                      </tr>
                    ))
                  : Array.from({ length: 6 }, (_, i) => (
                      <tr key={i}>
                        <td colSpan={7} className="px-4 py-3">
                          <Skeleton className="h-4" />
                        </td>
                      </tr>
                    ))}
              </tbody>
            </table>
            {pages > 1 && (
              <div className="flex items-center justify-between border-t border-rule px-4 py-2.5 text-sm text-ink-soft">
                <span className="tnum">
                  {page * PAGE_SIZE + 1}–{Math.min((page + 1) * PAGE_SIZE, total)} of {formatCount(total)}
                </span>
                <div className="flex gap-2">
                  <Button size="sm" variant="ghost" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>
                    Previous
                  </Button>
                  <Button size="sm" variant="ghost" disabled={page >= pages - 1} onClick={() => setPage((p) => p + 1)}>
                    Next
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  )
}

function Stat({ label, value, note }: { label: string; value: string | undefined; note?: string | undefined }) {
  return (
    <div className="bg-surface px-4 py-4">
      <dt className="text-sm text-ink-soft">{label}</dt>
      <dd className="mt-1 text-2xl font-semibold tracking-tight tnum">{value ?? <Skeleton className="h-8 w-16" />}</dd>
      {note && <dd className="text-xs text-ink-faint">{note}</dd>}
    </div>
  )
}
