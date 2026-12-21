import { clsx } from 'clsx'
import { useSettings } from '../../hooks/queries'
import { lineFill, lineLabel } from '../../lib/lines'

/** Line name with its color dot. Text stays in ink; the dot carries the color. */
export function PriorityTag({ priority, className }: { priority: string | null | undefined; className?: string }) {
  const { data: settings } = useSettings()
  // History rows from before the line was recorded have no priority.
  if (!priority) return <span className={clsx('text-ink-faint', className)}>—</span>
  return (
    <span className={clsx('inline-flex items-center gap-1.5 whitespace-nowrap', className)}>
      <span aria-hidden className={clsx('size-2 shrink-0 rounded-full', lineFill(priority, settings?.priorities))} />
      {lineLabel(priority)}
    </span>
  )
}
