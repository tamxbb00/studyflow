import { createContext, useContext } from 'react'
import type { Session, User } from '@supabase/supabase-js'

export type AuthValue = {
  user: User | null
  session: Session | null
  loading: boolean
  /* false when the Supabase keys are missing or wrong */
  configured: boolean
  /* plain-English reason the keys are wrong, or null */
  configProblem: string | null
  /* why Supabase could not start a session after Google sent the student back, or null */
  error: string | null
  /* returns an error message, or null when the redirect to Google started */
  signInWithGoogle: () => Promise<string | null>
  signOut: () => Promise<void>
}

export const AuthContext = createContext<AuthValue | null>(null)

export function useAuth(): AuthValue {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth must be used inside <AuthProvider>')
  return value
}