import { clsx } from 'clsx'
import { useId, type ComponentProps, type ReactNode } from 'react'

const control =
  'w-full rounded-md border border-rule-strong bg-surface px-3 text-sm text-ink placeholder:text-ink-faint transition-colors hover:border-ink-faint focus:border-focus focus:outline-none focus:ring-2 focus:ring-focus/20 aria-invalid:border-abandoned aria-invalid:ring-abandoned/15'

interface FieldProps {
  label: string
  hint?: ReactNode
  error?: string | null
  className?: string
  children: (props: { id: string; 'aria-describedby'?: string; 'aria-invalid'?: true }) => ReactNode
}

/** Label + control + hint/error, wired together for screen readers. */
export function Field({ label, hint, error, className, children }: FieldProps) {
  const id = useId()
  const descId = `${id}-desc`
  const hasDesc = Boolean(error || hint)
  return (
    <div className={clsx('flex flex-col gap-1.5', className)}>
      <label htmlFor={id} className="text-[0.8125rem] font-medium text-ink">
        {label}
      </label>
      {children({ id, 'aria-describedby': hasDesc ? descId : undefined, 'aria-invalid': error ? true : undefined })}
      {hasDesc && (
        <p id={descId} className={clsx('text-xs', error ? 'text-abandoned-ink' : 'text-ink-faint')}>
          {error || hint}
        </p>
      )}
    </div>
  )
}

export function Input({ className, ...rest }: ComponentProps<'input'>) {
  return <input className={clsx(control, 'h-9', className)} {...rest} />
}

export function Textarea({ className, ...rest }: ComponentProps<'textarea'>) {
  return <textarea className={clsx(control, 'py-2 leading-relaxed', className)} {...rest} />
}

export function Select({ className, ...rest }: ComponentProps<'select'>) {
  return <select className={clsx(control, 'h-9 pr-8', className)} {...rest} />
}
