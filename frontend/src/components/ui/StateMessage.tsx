import { clsx } from 'clsx'
import type { ReactNode } from 'react'

interface StateMessageProps {
  title: string
  children?: ReactNode
  action?: ReactNode
  tone?: 'neutral' | 'error'
  className?: string
}

/** Empty, error and not-found states: say what happened and what to do next. */
export function StateMessage({ title, children, action, tone = 'neutral', className }: StateMessageProps) {
  return (
    <div
      role={tone === 'error' ? 'alert' : undefined}
      className={clsx(
        'flex flex-col items-start gap-3 rounded-lg border border-dashed px-6 py-8',
        tone === 'error' ? 'border-abandoned/40 bg-abandoned/[0.03]' : 'border-rule-strong',
        className,
      )}
    >
      <div>
        <p className={clsx('font-semibold', tone === 'error' ? 'text-abandoned-ink' : 'text-ink')}>{title}</p>
        {children && <div className="mt-1 max-w-prose text-sm text-ink-soft">{children}</div>}
      </div>
      {action}
    </div>
  )
}

export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={clsx('animate-pulse rounded bg-rule/80', className)} />
}
