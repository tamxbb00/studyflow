import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import { useAuth } from './authContext'

/* How many files the student has in each folder of one section, so empty folders can say "Empty".
   Returns null while loading. The key is the folder's `subject` value.
   Change `reload` (for example add 1 to it) to load the counts again after an upload. */
export function useNoteCounts(section: string, reload = 0): Map<string, number> | null {
  const { user } = useAuth()
  const [counts, setCounts] = useState<Map<string, number> | null>(null)
  useEffect(() => {
    if (!supabase || !user) return
    let off = false
    void supabase
      .from('notes')
      .select('subject')
      .eq('section', section)
      .then(({ data }) => {
        if (off) return
        const m = new Map<string, number>()
        for (const r of (data ?? []) as { subject: string }[]) m.set(r.subject, (m.get(r.subject) ?? 0) + 1)
        setCounts(m)
      })
    return () => {
      off = true
    }
  }, [section, user, reload])
  return counts
}