import { useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Session } from '@supabase/supabase-js'
import { supabase, configProblem } from './supabase'
import { AuthContext, type AuthValue } from './authContext'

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
      signOut: async () => {
        if (supabase) await supabase.auth.signOut()
      },
    }),
    [session, loading, error],
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}