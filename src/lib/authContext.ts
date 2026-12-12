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
  /* email + password sign-in. Returns an error message, or null when the student is signed in */
  signInWithEmail: (email: string, password: string) => Promise<string | null>
  /* creates an account. 'signed-in' = ready to go, 'check-email' = Supabase sent a confirmation
     code first, otherwise an error message */
  signUpWithEmail: (
    name: string,
    email: string,
    password: string,
  ) => Promise<{ status: 'signed-in' | 'check-email' } | { status: 'error'; message: string }>
  /* checks the code from the sign-up email. Returns an error message, or null when the student is signed in */
  verifySignupCode: (email: string, code: string) => Promise<string | null>
  /* sends a fresh sign-up code. Returns an error message, or null */
  resendSignupCode: (email: string) => Promise<string | null>
  /* emails a password-reset code. Returns an error message, or null */
  sendResetCode: (email: string) => Promise<string | null>
  /* checks the reset code and saves the new password. Returns an error message, or null when done (and signed in) */
  resetPasswordWithCode: (email: string, code: string, newPassword: string) => Promise<string | null>
  signOut: () => Promise<void>
}

export const AuthContext = createContext<AuthValue | null>(null)

export function useAuth(): AuthValue {
  const value = useContext(AuthContext)
  if (!value) throw new Error('useAuth must be used inside <AuthProvider>')
  return value
}