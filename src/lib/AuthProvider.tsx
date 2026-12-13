import { useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase, configProblem } from './supabase'
import { AuthContext, type AuthValue } from './authContext'
import { claimOffline, clearOffline } from './offline'

export default function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [loading, setLoading] = useState(Boolean(supabase))
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!supabase) return

    /* initialize() reads the sign-in result from the address bar and reports a failure
       (for example a wrong key) instead of hiding it. */
    supabase.auth
      .initialize()
      .then(({ error: initError }) => {
        if (initError) setError(initError.message)
        return supabase!.auth.getSession()
      })
      .then(({ data }) => {
        setSession(data.session)
        setLoading(false)
      })
      .catch((e: unknown) => {
        setError(e instanceof Error ? e.message : 'Could not reach Supabase.')
        setLoading(false)
      })

    const { data } = supabase.auth.onAuthStateChange((_event, next) => {
      setSession(next)
    })
    return () => data.subscription.unsubscribe()
  }, [])

  /* offline notes saved by a different account are removed */
  const userId = session?.user.id
  useEffect(() => {
    if (userId) void claimOffline(userId)
  }, [userId])

  const value = useMemo<AuthValue>(
    () => ({
      user: session?.user ?? null,
      session,
      loading,
      configured: Boolean(supabase),
      configProblem,
      error,
      signInWithGoogle: async () => {
        if (!supabase) return configProblem
        const { error: signInError } = await supabase.auth.signInWithOAuth({
          provider: 'google',
          options: {
            redirectTo: window.location.origin,
            /* always let the student choose which Google account to use */
            queryParams: { prompt: 'select_account' },
          },
        })
        return signInError ? signInError.message : null
      },
      signInWithEmail: async (email, password) => {
        if (!supabase) return configProblem
        const { error: signInError } = await supabase.auth.signInWithPassword({ email, password })
        return signInError ? signInError.message : null
      },
      signUpWithEmail: async (name, email, password) => {
        if (!supabase) return { status: 'error', message: configProblem ?? 'Sign-up is not set up.' }
        const { data, error: signUpError } = await supabase.auth.signUp({
          email,
          password,
          options: { data: { full_name: name }, emailRedirectTo: window.location.origin },
        })
        if (signUpError) return { status: 'error', message: signUpError.message }
        /* Supabase hides "this email already exists" by returning a user with no identities */
        if (data.user && data.user.identities?.length === 0) {
          return { status: 'error', message: 'An account with this email already exists. Sign in instead.' }
        }
        return { status: data.session ? 'signed-in' : 'check-email' }
      },
      verifySignupCode: async (email, code) => {
        if (!supabase) return configProblem
        const { error: verifyError } = await supabase.auth.verifyOtp({ email, token: code, type: 'email' })
        return verifyError ? verifyError.message : null
      },
      resendSignupCode: async (email) => {
        if (!supabase) return configProblem
        const { error: resendError } = await supabase.auth.resend({ type: 'signup', email })
        return resendError ? resendError.message : null
      },
      sendResetCode: async (email) => {
        if (!supabase) return configProblem
        const { error: resetError } = await supabase.auth.resetPasswordForEmail(email)
        return resetError ? resetError.message : null
      },
      resetPasswordWithCode: async (email, code, newPassword) => {
        if (!supabase) return configProblem
        const { error: verifyError } = await supabase.auth.verifyOtp({ email, token: code, type: 'recovery' })
        if (verifyError) return verifyError.message
        const { error: updateError } = await supabase.auth.updateUser({ password: newPassword })
        return updateError ? updateError.message : null
      },
      signOut: async () => {
        await clearOffline()
        if (supabase) await supabase.auth.signOut()
      },
    }),
    [session, loading, error],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}