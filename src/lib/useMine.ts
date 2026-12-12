import { useCallback, useState } from 'react'
import { report } from './toast'
import { supabase } from './supabase'
import { useAuth } from './authContext'
import { useProfile } from './useProfile'

export type MineKey = 'annaProgramme' | 'bduProgramme'

/* The student's saved choices ("my programme") live inside profiles.answers, next to the sign-up answers. */
export function useMine() {
  const { user } = useAuth()
  const { profile, loading, error } = useProfile()
  const [over, setOver] = useState<Record<string, string>>({})
  const answers = { ...(profile?.answers ?? {}), ...over } as Record<string, unknown>

  const get = (key: string): string | null => (typeof answers[key] === 'string' ? (answers[key] as string) : null)

  /* Returns null when saved, or an error message. */
  const set = useCallback(
    async (key: MineKey, value: string): Promise<string | null> => {
      if (!supabase || !user || !profile) return 'Not signed in'
      const next = { ...profile.answers, ...over, [key]: value }
      const { error: saveError } = await supabase.from('profiles').update({ answers: next }).eq('id', user.id)
      if (saveError) return report(saveError.message, null)
      setOver((o) => ({ ...o, [key]: value }))
      return report(null, 'saved')
    },
    [user, profile, over],
  )

  return { answers, get, set, loading, error }
}

const SHORT: Record<string, string[]> = {
  cse: ['computer', 'science'],
  it: ['information', 'technology'],
  ece: ['electronics', 'communication'],
  eee: ['electrical', 'electronics'],
  mech: ['mechanical'],
  aids: ['artificial', 'intelligence', 'data', 'science'],
  ai: ['artificial', 'intelligence'],
  ds: ['data', 'science'],
  iot: ['internet', 'things'],
  csbs: ['business', 'systems'],
}

/* Guesses the programme from the text typed in the sign-up questions, for example "CSE Cyber Security".
   Returns a programme only when exactly one matches. */
export function suggestProgramme<T extends { name: string }>(text: string, list: T[]): T | null {
  const words = text
    .toLowerCase()
    .replace(/[^a-z0-9 ]/g, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .flatMap((w) => SHORT[w] ?? [w])
  if (words.length === 0) return null
  const hits = list.filter((p) => words.every((w) => p.name.toLowerCase().includes(w)))
  return hits.length === 1 ? hits[0] : null
}