import { createContext, use } from 'react'

export interface StaffAuth {
  signedIn: boolean
  /**
   * Run `action` as staff: right away if signed in, otherwise after the
   * staff sign-in dialog succeeds. `reason` is shown in the dialog.
   */
  requireStaff: (action: () => void, reason?: string) => void
  signOut: () => void
}

export const StaffAuthContext = createContext<StaffAuth | null>(null)

export function useStaffAuth(): StaffAuth {
  const ctx = use(StaffAuthContext)
  if (!ctx) throw new Error('useStaffAuth must be used inside <StaffAuthProvider>')
  return ctx
}
