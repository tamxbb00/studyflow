import { useCallback, useEffect, useState } from 'react'
import { supabase } from './supabase'
import { useAuth } from './authContext'

/* How many different practice quizzes the student has checked for each subject (subject key -> count). */
export function useMcqProgress() {
  const { user } = useAuth()
  const [counts, setCounts] = useState<Record<string, number> | null>(null)
  const [tick, setTick] = useState(0)

  useEffect(() => {
    if (!supabase || !user) return
    const client = supabase
    let off = false
    void (async () => {
      const { data, error } = await client.from('mcq_progress').select('subject_key').limit(2000)
      if (off) return
      if (error || !data) {
        setCounts({}) // table missing or offline: show zero rather than break the page
        return
      }
      const c: Record<string, number> = {}
      for (const r of data as { subject_key: string }[]) c[r.subject_key] = (c[r.subject_key] ?? 0) + 1
      setCounts(c)
    })()
    return () => {
      off = true
    }
  }, [user, tick])

  /* Saves one finished quiz. The same quiz for the same subject counts once. */
  const record = useCallback(
    async (subjectKey: string, key: string): Promise<void> => {
      if (!supabase || !user) return
      await supabase.from('mcq_progress').upsert({ user_id: user.id, subject_key: subjectKey.slice(0, 200), quiz_key: key }, { onConflict: 'user_id,subject_key,quiz_key', ignoreDuplicates: true })
      setTick((n) => n + 1)
    },
    [user],
  )

  return { counts, record }
}