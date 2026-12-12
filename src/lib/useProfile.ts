import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import { track } from './toast'
import { useAuth } from './authContext'

export type Profile = {
  id: string
  full_name: string | null
  avatar_url: string | null
  language: 'en' | 'ta'
  onboarding_done: boolean
  answers: Record<string, unknown>
}

/* Loads the signed-in student's own row from the profiles table.
   Row Level Security means the database only ever returns their own row.
   If the row does not exist yet (first sign-in), it is created here. */
export function useProfile() {
  const { user } = useAuth()
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!supabase || !user) return
    const client = supabase
    let cancelled = false

    async function load() {
      if (!user) return
      const { data, error: readError } = await client
        .from('profiles')
        .select('*')
        .eq('id', user.id)
        .maybeSingle()
      if (cancelled) return
      if (readError) {
        setError(readError.message)
        setLoading(false)
        return
      }
      if (data) {
        setProfile(data as Profile)
        setLoading(false)
        return
      }

      /* No row yet: create it from the Google details. */
      const meta = user.user_metadata as Record<string, string | undefined>
      const { data: created, error: createError } = await client
        .from('profiles')
        .insert({
          id: user.id,
          full_name: meta.full_name ?? meta.name ?? null,
          avatar_url: meta.avatar_url ?? meta.picture ?? null,
        })
        .select()
        .single()
      if (cancelled) return
      if (createError) setError(createError.message)
      else setProfile(created as Profile)
      setLoading(false)
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [user])

  /* Saves some answers (for example travel time or tuition) into the profile, keeping the others. Returns null when it worked. */
  async function saveAnswers(patch: Record<string, unknown>): Promise<string | null> {
    if (!supabase || !profile) return 'Not signed in'
    const answers = { ...profile.answers, ...patch }
    const { error: e } = await supabase.from('profiles').update({ answers }).eq('id', profile.id)
    if (e) return e.message
    setProfile({ ...profile, answers })
    return null
  }

  return { profile, loading, error, saveAnswers: (patch: Record<string, unknown>) => track(saveAnswers(patch), 'saved') }
}