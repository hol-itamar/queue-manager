import { clsx } from 'clsx'
import { X } from 'lucide-react'
import { useEffect, useId, useRef, type ReactNode } from 'react'

interface DialogProps {
  open: boolean
  onClose: () => void
  title: string
  description?: ReactNode
  children: ReactNode
  footer?: ReactNode
  className?: string
}

/**
 * Built on the native <dialog> element: the browser handles focus trapping,
 * Esc to close, the backdrop and inert background, so no modal library.
 */
export function Dialog({ open, onClose, title, description, children, footer, className }: DialogProps) {
  const ref = useRef<HTMLDialogElement>(null)
  const titleId = useId()

  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (open && !el.open) el.showModal()
    if (!open && el.open) el.close()
  }, [open])

  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => {
        // Click on the backdrop (the dialog element itself, outside the panel) closes.
        if (e.target === e.currentTarget) onClose()
      }}
      aria-labelledby={titleId}
      className={clsx(
        'm-auto w-[min(30rem,calc(100vw-2rem))] bg-transparent p-0 text-ink',
        className,
      )}
    >
      {open && (
        <div
          className="flex max-h-[calc(100dvh-4rem)] flex-col rounded-lg bg-surface shadow-[0_12px_40px_-12px_rgb(23_32_58/0.35)]"
        >
          <header className="flex items-start justify-between gap-4 border-b border-rule px-5 py-4">
            <div className="min-w-0">
              <h2 id={titleId} className="text-base font-semibold">
                {title}
              </h2>
              {description && <div className="mt-0.5 text-sm text-ink-soft">{description}</div>}
            </div>
            <button
              type="button"
              onClick={onClose}
              className="-mr-1.5 rounded-md p-1.5 text-ink-faint hover:bg-ink/5 hover:text-ink"
              aria-label="Close"
            >
              <X className="size-4" />
            </button>
          </header>
          <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>
          {footer && <footer className="flex justify-end gap-2 border-t border-rule px-5 py-3">{footer}</footer>}
        </div>
      )}
    </dialog>
  )
}
