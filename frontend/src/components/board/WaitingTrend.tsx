import { MAX_SAMPLES } from '../../hooks/useWaitingSamples'

export function WaitingTrend({ values, className }: { values: number[]; className?: string }) {
  const width = 240
  const height = 44
  const last = values.at(-1)

  if (values.length < 2) {
    return (
      <svg viewBox={`0 0 ${width} ${height}`} className={className} aria-hidden>
        <line x1="0" x2={width} y1={height - 1} y2={height - 1} stroke="var(--color-rule-strong)" strokeDasharray="3 4" />
      </svg>
    )
  }

  const max = Math.max(...values, 1)
  const step = width / (MAX_SAMPLES - 1)
  const start = width - (values.length - 1) * step
  const y = (v: number) => height - 3 - (v / max) * (height - 10)
  const points = values.map((v, i) => `${(start + i * step).toFixed(1)},${y(v).toFixed(1)}`).join(' ')

  return (
    <svg viewBox={`0 0 ${width} ${height}`} className={className} role="img" aria-label={`People waiting over the last few minutes, now ${last}`}>
      <polyline points={`${start},${height} ${points} ${width},${height}`} fill="var(--color-line-0)" fillOpacity="0.08" stroke="none" />
      <polyline points={points} fill="none" stroke="var(--color-line-0)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={width - 0.5} cy={y(last ?? 0)} r="4" fill="var(--color-line-0)" stroke="var(--color-surface)" strokeWidth="2" />
    </svg>
  )
}
