import { useMutation } from '@tanstack/react-query'
import { useRef, useState, useSyncExternalStore, type FormEvent, type ReactNode } from 'react'
import { api } from '../../api/client'
import { ApiError, errorMessage } from '../../api/errors'
import { staffSession } from '../../api/session'
import { config } from '../../config'
import { StaffAuthContext } from '../../hooks/staffAuthContext'
import { Button } from '../ui/Button'
import { Dialog } from '../ui/Dialog'
import { Field, Input } from '../ui/Field'

/**
 * Staff-only actions (calling the next person, removing someone) need a
 * session. Anything can ask for one with requireStaff(); this provider owns
 * the single sign-in dialog and runs the waiting action once signed in.
 */
export function StaffAuthProvider({ children }: { children: ReactNode }) {
  const session = useSyncExternalStore(staffSession.subscribe, staffSession.get)
  const [prompt, setPrompt] = useState<{ reason?: string } | null>(null)
  const pending = useRef<(() => void) | null>(null)

  // An expired session still reads as signed in until the next staff action,
  // which finds it expired (staffSession.token()) and asks to sign in again.
  const signedIn = !config.features.staffLogin || session !== null

  const requireStaff = (action: () => void, reason?: string) => {
    if (!config.features.staffLogin || staffSession.token()) return action()
    pending.current = action
    setPrompt({ reason })
  }

  const close = () => {
    pending.current = null
    setPrompt(null)
  }

  const onSignedIn = () => {
    const action = pending.current
    pending.current = null
    setPrompt(null)
    action?.()
  }

  return (
    <StaffAuthContext value={{ signedIn, requireStaff, signOut: () => staffSession.clear() }}>
      {children}
      <SignInDialog open={prompt !== null} reason={prompt?.reason} onClose={close} onSignedIn={onSignedIn} />
    </StaffAuthContext>
  )
}

interface SignInDialogProps {
  open: boolean
  reason?: string
  onClose: () => void
  onSignedIn: () => void
}

function SignInDialog({ open, reason, onClose, onSignedIn }: SignInDialogProps) {
  const [password, setPassword] = useState('')
  const login = useMutation({
    mutationFn: (pw: string) => api.login(pw),
    onSuccess: (session) => {
      staffSession.set(session)
      setPassword('')
      onSignedIn()
    },
    // Shown inline below, not as a toast.
    meta: { silent: true },
  })

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (password) login.mutate(password)
  }

  const close = () => {
    setPassword('')
    login.reset()
    onClose()
  }

  const error = login.error
    ? login.error instanceof ApiError && login.error.isUnauthorized
      ? 'That password is not right.'
      : errorMessage(login.error)
    : null

  return (
    <Dialog open={open} onClose={close} title="Staff sign in" description={reason ?? 'Calling and removing people is for staff only.'}>
      <form onSubmit={submit} className="space-y-4">
        <Field label="Staff password" error={error} hint={config.useMock ? 'Demo password: staff' : undefined}>
          {(props) => (
            <Input
              {...props}
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="current-password"
              autoFocus
            />
          )}
        </Field>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={close}>
            Cancel
          </Button>
          <Button type="submit" variant="primary" loading={login.isPending} disabled={!password}>
            Sign in
          </Button>
        </div>
      </form>
    </Dialog>
  )
}
