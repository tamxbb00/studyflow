import { useCallback, useEffect, useState } from 'react'
import { supabase } from './supabase'
import { useAuth } from './authContext'
import { dayKey } from './focusLog'

export const ASSIGNMENTS_PER_SUBJECT = 4
export type Assignment = { id: string; subject_key: string; subject_title: string; n: number; due: string | null; done: boolean }

/* Whole days from today to a "YYYY-MM-DD" due date: 0 is today, negative is late. */
export function daysLeft(due: string, now: Date): number {
  const [y, m, d] = due.split('-').map(Number)
  const a = new Date(y, m - 1, d).getTime()
  const b = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()
  return Math.round((a - b) / 86400000)
}

/* All of the student's assignments (every subject). Each subject has up to 4, numbered 1 to 4. */
export function useAssignments() {
  const { user } = useAuth()
  const [rows, setRows] = useState<Assignment[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [tick, setTick] = useState(0)

  useEffect(() => {
    if (!supabase || !user) return
    const client = supabase
    let off = false
    void (async () => {
      const { data, error: e } = await client.from('assignments').select('id,subject_key,subject_title,n,due,done').limit(2000)
      if (off) return
      if (e || !data) {
        setRows([]) // table missing or offline: show an empty list rather than break the page
        setError(e?.message ?? null)
        return
      }
      setRows(data as Assignment[])
      setError(null)
    })()
    return () => {
      off = true
    }
  }, [user, tick])

  /* Saves one assignment's due date and/or done state. Creates the row the first time. */
  const save = useCallback(
    async (subjectKey: string, subjectTitle: string, n: number, patch: { due?: string | null; done?: boolean }): Promise<void> => {
      if (!supabase || !user) return
      setRows((old) => {
        const list = old ?? []
        const has = list.some((x) => x.subject_key === subjectKey && x.n === n)
        if (has) return list.map((x) => (x.subject_key === subjectKey && x.n === n ? { ...x, ...patch } : x))
        return [...list, { id: `${subjectKey}-${n}`, subject_key: subjectKey, subject_title: subjectTitle, n, due: patch.due ?? null, done: patch.done ?? false }]
      })
      const { error: e } = await supabase
        .from('assignments')
        .upsert(
          { user_id: user.id, subject_key: subjectKey.slice(0, 200), subject_title: subjectTitle.slice(0, 200), n, ...patch, updated_at: new Date().toISOString() },
          { onConflict: 'user_id,subject_key,n' },
        )
      if (e) setError(e.message)
      setTick((k) => k + 1)
    },
    [user],
  )

  return { rows, error, save }
}

/* Open assignments that are late or due within 2 days, soonest first. */
export function dueSoon(rows: Assignment[] | null, now: Date): Assignment[] {
  return (rows ?? [])
    .filter((x) => !x.done && x.due && daysLeft(x.due, now) <= 2)
    .sort((a, b) => (a.due as string).localeCompare(b.due as string))
}

export const today = (): string => dayKey(new Date())