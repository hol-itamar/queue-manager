import { clsx } from 'clsx'
import { KeyRound, LogOut } from 'lucide-react'
import { Link, NavLink, Outlet } from 'react-router'
import { config } from '../../config'
import { useHealth } from '../../hooks/queries'
import { useLiveUpdates } from '../../hooks/liveUpdatesContext'
import { useStaffAuth } from '../../hooks/staffAuthContext'

const NAV = [
  { to: '/', label: 'Board' },
  { to: '/join', label: 'Join' },
  { to: '/history', label: 'History' },
]

export function AppLayout() {
  return (
    <div className="flex min-h-dvh flex-col">
      <header className="sticky top-0 z-10 border-b border-rule bg-paper/90 backdrop-blur">
        <div className="mx-auto flex h-14 max-w-7xl items-center gap-2 px-4 sm:gap-4 sm:px-6">
          <Link to="/" className="flex items-center gap-2.5 font-semibold tracking-tight">
            <img src="/favicon.svg" alt="" className="size-6" />
            <span className="hidden md:inline">Queue Manager</span>
          </Link>
          <nav aria-label="Main" className="flex items-center gap-1">
            {NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  clsx(
                    'rounded-md px-2.5 py-1.5 text-sm transition-colors',
                    isActive ? 'bg-ink/[0.07] font-medium text-ink' : 'text-ink-soft hover:text-ink',
                  )
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>
          {config.useMock && (
            <span
              className="hidden rounded-full border border-line-1/50 bg-line-1/10 px-2 py-0.5 text-xs font-medium text-[#7a5200] sm:inline"
              title="Running against an in-browser fake backend (VITE_USE_MOCK=true). Data resets on reload."
            >
              Demo data
            </span>
          )}
          <div className="ml-auto flex items-center gap-3 sm:gap-6">
            <LiveToggle />
            <HealthIndicator />
            <StaffButton />
          </div>
        </div>
      </header>
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 sm:py-8">
        <Outlet />
      </main>
    </div>
  )
}

function LiveToggle() {
  const { live, setLive } = useLiveUpdates()
  return (
    <label className="flex cursor-pointer items-center gap-2 text-[0.8125rem] text-ink-soft select-none">
      <span className="hidden sm:inline">Live updates</span>
      <button
        type="button"
        role="switch"
        aria-label="Live updates"
        aria-checked={live}
        onClick={() => setLive(!live)}
        className={clsx(
          'relative h-5 w-9 rounded-full transition-colors',
          live ? 'bg-served' : 'bg-rule-strong',
        )}
      >
        <span
          className={clsx(
            'absolute top-0.5 left-0.5 size-4 rounded-full bg-white shadow-sm transition-transform',
            live && 'translate-x-4',
          )}
        />
      </button>
    </label>
  )
}

function StaffButton() {
  const { signedIn, requireStaff, signOut } = useStaffAuth()
  if (!config.features.staffLogin) return null
  const base = 'inline-flex items-center gap-1.5 whitespace-nowrap rounded-md px-2 py-1 text-[0.8125rem] text-ink-soft hover:text-ink'
  return signedIn ? (
    <button type="button" onClick={signOut} className={clsx(base, 'hover:bg-ink/5')} aria-label="Sign out of staff" title="Signed in as staff">
      <LogOut className="size-4 sm:hidden" aria-hidden />
      <span className="hidden sm:inline">Staff: sign out</span>
    </button>
  ) : (
    <button
      type="button"
      onClick={() => requireStaff(() => {})}
      className={clsx(base, 'border border-rule-strong hover:border-ink-faint')}
      aria-label="Staff sign in"
    >
      <KeyRound className="size-4 sm:hidden" aria-hidden />
      <span className="hidden sm:inline">Staff sign in</span>
    </button>
  )
}

function HealthIndicator() {
  const { data, isError, isPending } = useHealth()
  const state = isPending ? 'checking' : isError ? 'down' : data?.status === 'ok' ? 'up' : 'degraded'
  const text = { checking: 'Checking API', up: 'API online', degraded: 'API degraded', down: 'API offline' }[state]

  return (
    <span className="flex items-center gap-2 text-[0.8125rem] text-ink-soft" role="status" title={data?.version ? `Backend version ${data.version}` : undefined}>
      <span
        aria-hidden
        className={clsx(
          'size-2 rounded-full',
          state === 'up' && 'bg-served',
          state === 'degraded' && 'bg-line-1',
          state === 'down' && 'bg-abandoned',
          state === 'checking' && 'animate-pulse bg-ink-faint',
        )}
      />
      <span className="hidden sm:inline">{text}</span>
    </span>
  )
}
