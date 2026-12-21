import { clsx } from 'clsx'
import { useState, type FormEvent } from 'react'
import type { JoinResponse } from '../api/types'
import { errorMessage } from '../api/errors'
import { Button } from '../components/ui/Button'
import { Field, Input } from '../components/ui/Field'
import { StateMessage } from '../components/ui/StateMessage'
import { useHistory, useJoin, useSettings, useSnapshot } from '../hooks/queries'
import { formatClock, formatWait } from '../lib/format'
import { lineFill, lineLabel } from '../lib/lines'

/**
 * The customer's screen: get a ticket, then watch your place update.
 * Works on a phone or as a kiosk tablet at the entrance.
 */
export function JoinPage() {
  const [joined, setJoined] = useState<JoinResponse | null>(null)
  return (
    <div className="mx-auto max-w-md">
      {joined ? <TicketView joined={joined} onDone={() => setJoined(null)} /> : <JoinForm onJoined={setJoined} />}
    </div>
  )
}

function JoinForm({ onJoined }: { onJoined: (r: JoinResponse) => void }) {
  const settings = useSettings()
  const snapshot = useSnapshot()
  const join = useJoin()
  const [name, setName] = useState('')
  const [priority, setPriority] = useState<string | null>(null)
  const [touched, setTouched] = useState(false)

  const priorities = settings.data?.priorities ?? []
  const selected = priority ?? priorities.at(-1) ?? null // default: the regular (last) line
  const nameError = touched && !name.trim() ? 'Enter your name so staff can call you.' : null
  const full = snapshot.data ? snapshot.data.waiting >= snapshot.data.capacity : false

  const submit = (e: FormEvent) => {
    e.preventDefault()
    setTouched(true)
    if (!name.trim() || !selected) return
    join.mutate({ name: name.trim(), priority: selected }, { onSuccess: onJoined })
  }

  if (settings.isError) {
    return (
      <StateMessage tone="error" title="Couldn't load the lines">
        {errorMessage(settings.error)}
      </StateMessage>
    )
  }

  return (
    <form onSubmit={submit} noValidate className="rounded-xl border border-rule bg-surface p-5 sm:p-6">
      <h1 className="text-2xl font-semibold tracking-tight">Get a ticket</h1>
      <p className="mt-1 text-ink-soft">Join the line and we'll call your number.</p>

      <div className="mt-6 space-y-5">
        <Field label="Your name" error={nameError}>
          {(props) => (
            <Input
              {...props}
              value={name}
              onChange={(e) => setName(e.target.value)}
              onBlur={() => setTouched(true)}
              maxLength={60}
              autoComplete="name"
              autoFocus
              placeholder="e.g. Noa Levi"
            />
          )}
        </Field>

        <fieldset>
          <legend className="text-[0.8125rem] font-medium">Line</legend>
          <div className="mt-1.5 grid gap-2">
            {priorities.map((p) => {
              const waiting = snapshot.data?.lines.find((l) => l.priority === p)?.tickets.length
              const checked = selected === p
              return (
                <label
                  key={p}
                  className={clsx(
                    'flex cursor-pointer items-center gap-3 rounded-lg border px-3.5 py-3 transition-colors',
                    checked ? 'border-ink bg-ink/[0.03] ring-1 ring-ink' : 'border-rule-strong hover:border-ink-faint',
                  )}
                >
                  <input type="radio" name="priority" value={p} checked={checked} onChange={() => setPriority(p)} className="sr-only" />
                  <span aria-hidden className={clsx('size-2.5 rounded-full', lineFill(p, priorities))} />
                  <span className="flex-1 font-medium">{lineLabel(p)}</span>
                  <span className="text-sm text-ink-faint tnum">{waiting === undefined ? '' : `${waiting} waiting`}</span>
                </label>
              )
            })}
            {settings.isPending && <p className="text-sm text-ink-faint">Loading lines…</p>}
          </div>
        </fieldset>
      </div>

      {full && (
        <p role="alert" className="mt-5 text-sm text-abandoned-ink">
          The line is full right now. Try again in a few minutes.
        </p>
      )}

      <Button type="submit" variant="primary" className="mt-6 h-11 w-full text-base" loading={join.isPending} disabled={!selected || full}>
        Join the line
      </Button>
    </form>
  )
}

function TicketView({ joined, onDone }: { joined: JoinResponse; onDone: () => void }) {
  const settings = useSettings()
  const snapshot = useSnapshot()
  const { ticket } = joined
  // Local clock, not server time: only snapshots fetched after joining can tell us we're gone.
  const [shownAt] = useState(() => Date.now())

  // Live place: everyone in higher-priority lines, plus those ahead in mine.
  let place: number | null = null
  if (snapshot.data) {
    let ahead = 0
    for (const line of snapshot.data.lines) {
      const i = line.tickets.findIndex((t) => t.id === ticket.id)
      if (i >= 0) {
        place = ahead + i + 1
        break
      }
      ahead += line.tickets.length
    }
  }
  // Fresh snapshot without my ticket: I was called or removed. History tells which.
  const gone = snapshot.data !== undefined && place === null && snapshot.dataUpdatedAt > shownAt
  const history = useHistory({ limit: 50 }, { enabled: gone })
  const ending = history.data?.items.find((e) => e.id === ticket.id)

  return (
    <div className="overflow-hidden rounded-xl border border-rule bg-surface">
      <div className={clsx('h-1.5', lineFill(ticket.priority, settings.data?.priorities))} />
      <div className="p-5 text-center sm:p-6" aria-live="polite">
        <p className="text-sm text-ink-soft">Your number</p>
        <p className="ticket-in mt-1 text-8xl leading-none font-semibold tracking-tight tnum">#{ticket.id}</p>
        <p className="mt-3 text-lg font-medium">{ticket.name}</p>
        <p className="text-sm text-ink-faint">
          {lineLabel(ticket.priority)} line, joined at {formatClock(ticket.joined_at)}
        </p>

        <div className="mt-6 rounded-lg bg-paper px-4 py-4">
          {gone ? (
            <p className="text-lg font-semibold">
              {ending?.outcome === 'abandoned' ? "You're no longer in the line." : ending ? "It's your turn. Please go to the desk." : 'Your number was called.'}
            </p>
          ) : (
            <dl className="grid grid-cols-2 gap-4 text-left">
              <div>
                <dt className="text-sm text-ink-soft">Your place</dt>
                <dd className="text-3xl font-semibold tnum">{place ?? joined.position}</dd>
              </div>
              <div>
                <dt className="text-sm text-ink-soft">Recent average wait</dt>
                <dd className="text-3xl font-semibold tnum">{formatWait(joined.average_wait_seconds)}</dd>
              </div>
            </dl>
          )}
        </div>
        {!gone && <p className="mt-3 text-xs text-ink-faint">Keep this screen open. Your place updates by itself.</p>}

        <Button variant="secondary" className="mt-6 w-full" onClick={onDone}>
          Get another ticket
        </Button>
      </div>
    </div>
  )
}
