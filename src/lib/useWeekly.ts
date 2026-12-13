import { useEffect, useState } from 'react'
import { supabase } from './supabase'
import { useAuth } from './authContext'
import { dayKey, loadLog } from './focusLog'
import { buildWeek, type WeekData, type WeekReport } from './weekly'

/* The student's last 7 days: timer minutes (kept on this device) plus tasks, written answers and notes from the database.
   Returns null while loading. If the database cannot be read, the report still shows the timer part. */
export function useWeekly(): WeekReport | null {
  const { user } = useAuth()
  const [report, setReport] = useState<WeekReport | null>(null)

  useEffect(() => {
    let cancelled = false
    async function load() {
      const today = new Date()
      const empty: WeekData = { tasks: [], writing: [], notes: [] }
      let data = empty
      if (supabase && user) {
        const since = new Date(today.getFullYear(), today.getMonth(), today.getDate() - 59)
        const [tasks, writing, notes] = await Promise.all([
          supabase.from('tasks').select('day,done').gte('day', dayKey(since)),
          supabase.from('writing_attempts').select('score,marks,created_at').gte('created_at', since.toISOString()),
          supabase.from('notes').select('created_at').gte('created_at', since.toISOString()),
        ])
        data = {
          tasks: (tasks.data as WeekData['tasks'] | null) ?? [],
          writing: (writing.data as WeekData['writing'] | null) ?? [],
          notes: (notes.data as WeekData['notes'] | null) ?? [],
        }
      }
      if (!cancelled) setReport(buildWeek(loadLog(), data, today))
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [user])

  return report
}