/**
 * Colors for priority lines. A line's color comes from its position in the
 * priority list the backend returns (position 0 = served first), so it's
 * the same on every screen. More than five lines fall back to gray rather
 * than reusing a color, so two lines never look the same.
 */
const FILLS = ['bg-line-0', 'bg-line-1', 'bg-line-2', 'bg-line-3', 'bg-line-4'] as const
const VARS = ['--color-line-0', '--color-line-1', '--color-line-2', '--color-line-3', '--color-line-4'] as const

function indexOf(priority: string | null | undefined, priorities: string[] | undefined) {
  if (!priority || !priorities) return -1
  return priorities.indexOf(priority)
}

export function lineFill(priority: string | null | undefined, priorities: string[] | undefined): string {
  return FILLS[indexOf(priority, priorities)] ?? 'bg-ink-faint'
}

/** For SVG fills/strokes. */
export function lineColor(priority: string | null | undefined, priorities: string[] | undefined): string {
  const v = VARS[indexOf(priority, priorities)]
  return v ? `var(${v})` : 'var(--color-ink-faint)'
}

/** "online" → "Online". Backend names are used as-is otherwise. */
export function lineLabel(priority: string | null | undefined): string {
  if (!priority) return 'Unknown line'
  return priority.charAt(0).toUpperCase() + priority.slice(1)
}
