import { useCallback, useEffect, useState } from 'react'
import { supabase } from './supabase'
import { useAuth } from './authContext'

export type PQ = {
  id: string
  subject_key: string
  subject_title: string
  question: string
  marks: number
  answer_key: string
  my_answer: string
  done: boolean
  created_at: string
}

/* The common marks. Any number from 1 to 20 also works. */
export const QUICK_MARKS = [1, 3, 12]

/* Suggested writing time in minutes for one question worth `marks`. */
export function minutesFor(marks: number): number {
  if (marks <= 1) return 2
  if (marks <= 2) return 3
  if (marks <= 3) return 5
  if (marks <= 5) return 8
  if (marks <= 8) return 12
  if (marks <= 12) return 20
  if (marks <= 13) return 22
  if (marks <= 15) return 26
  return Math.round(marks * 1.8)
}

export const clampMarks = (n: number): number => Math.min(20, Math.max(1, Math.round(n) || 2))

/* 1m, 3m and 12m filters, a custom marks number, or all. */
export type MarksFilter = 'all' | number
export const sortQuestions = (list: PQ[], desc: boolean): PQ[] =>
  [...list].sort((a, b) => (desc ? b.marks - a.marks : a.marks - b.marks) || a.created_at.localeCompare(b.created_at))

/* The student's practice questions for one subject, with the actions that change them. */
export function usePractice(subjectKey: string, subjectTitle: string) {
  const { user } = useAuth()
  const [rows, setRows] = useState<PQ[] | null>(null)
  const [notes, setNotes] = useState('')
  const [broken, setBroken] = useState(false)
  const [tick, setTick] = useState(0)
  const reload = useCallback(() => setTick((n) => n + 1), [])

  useEffect(() => {
    if (!supabase || !user || !subjectKey) return
    const client = supabase
    let off = false
    void (async () => {
      const q = await client.from('practice_questions').select('id,subject_key,subject_title,question,marks,answer_key,my_answer,done,created_at').eq('subject_key', subjectKey).order('created_at', { ascending: true }).limit(300)
      if (off) return
      if (q.error) {
        setBroken(true)
        setRows([])
        return
      }
      const n = await client.from('practice_notes').select('content').eq('subject_key', subjectKey).maybeSingle()
      if (off) return
      setBroken(false)
      setRows((q.data ?? []) as PQ[])
      setNotes((n.data as { content?: string } | null)?.content ?? '')
    })()
    return () => {
      off = true
    }
  }, [user, subjectKey, tick])

  /* Adds several questions at once. Returns an error text, or null. */
  const add = useCallback(
    async (items: { question: string; marks: number }[]): Promise<string | null> => {
      if (!supabase || !user) return 'signin'
      const rowsToAdd = items.map((i) => ({ subject_key: subjectKey.slice(0, 200), subject_title: subjectTitle.slice(0, 200), question: i.question.trim().slice(0, 600), marks: clampMarks(i.marks) }))
      const { error } = await supabase.from('practice_questions').insert(rowsToAdd)
      if (error) return /practice_full/.test(error.message) ? 'full' : 'missing'
      reload()
      return null
    },
    [user, subjectKey, subjectTitle, reload],
  )

  /* Saves a change to one question and shows it straight away. */
  const patch = useCallback(
    async (id: string, change: Partial<PQ>): Promise<void> => {
      if (!supabase) return
      setRows((old) => (old ?? []).map((r) => (r.id === id ? { ...r, ...change } : r)))
      const body: Record<string, unknown> = {}
      for (const k of ['my_answer', 'answer_key', 'done', 'marks', 'question'] as const) if (change[k] !== undefined) body[k] = change[k]
      if (change.done !== undefined) body.done_at = change.done ? new Date().toISOString() : null
      await supabase.from('practice_questions').update(body).eq('id', id)
    },
    [],
  )

  const remove = useCallback(
    async (id: string): Promise<void> => {
      if (!supabase) return
      setRows((old) => (old ?? []).filter((r) => r.id !== id))
      await supabase.from('practice_questions').delete().eq('id', id)
    },
    [],
  )

  /* Adds optional notes or an answer key for the subject (text read from a file or photo). */
  const saveNotes = useCallback(
    async (content: string): Promise<void> => {
      if (!supabase || !user) return
      const text = content.slice(0, 12000)
      setNotes(text)
      await supabase.from('practice_notes').upsert({ user_id: user.id, subject_key: subjectKey.slice(0, 200), content: text, updated_at: new Date().toISOString() }, { onConflict: 'user_id,subject_key' })
    },
    [user, subjectKey],
  )

  return { rows, notes, broken, add, patch, remove, saveNotes, reload }
}

/* Every subject that still has questions waiting (for the dashboard reminder). */
export function usePendingPractice(): { loading: boolean; subjects: { key: string; title: string; count: number }[]; total: number } {
  const { user } = useAuth()
  const [rows, setRows] = useState<{ subject_key: string; subject_title: string }[] | null>(null)
  useEffect(() => {
    if (!supabase || !user) return
    let off = false
    void supabase
      .from('practice_questions')
      .select('subject_key,subject_title')
      .eq('done', false)
      .limit(300)
      .then(({ data, error }) => {
        if (!off) setRows(error ? [] : ((data ?? []) as { subject_key: string; subject_title: string }[]))
      })
    return () => {
      off = true
    }
  }, [user])
  const map = new Map<string, { key: string; title: string; count: number }>()
  for (const r of rows ?? []) {
    const e = map.get(r.subject_key) ?? { key: r.subject_key, title: r.subject_title || r.subject_key, count: 0 }
    e.count++
    map.set(r.subject_key, e)
  }
  return { loading: rows === null, subjects: [...map.values()], total: rows?.length ?? 0 }
}

/* Marks a text like "[13]" or "(2 marks)" is not needed here: the AI reads marks from the paper. This only turns an AI reply into questions. */
export function parseExtracted(answer: string): { question: string; marks: number }[] {
  try {
    const list = (JSON.parse(answer) as { questions?: { question?: unknown; marks?: unknown }[] }).questions
    if (!Array.isArray(list)) return []
    return list
      .map((x) => ({ question: typeof x.question === 'string' ? x.question.trim() : '', marks: Math.min(20, Math.max(0, Math.round(Number(x.marks)) || 0)) }))
      .filter((x) => x.question.length >= 5)
  } catch {
    return []
  }
}