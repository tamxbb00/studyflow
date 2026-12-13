import { useCallback, useEffect, useState } from 'react'
import { supabase } from './supabase'
import { useAuth } from './authContext'
import { dayKey } from './focusLog'

export const MARK_CHOICES = [2, 5, 10, 13, 15] as const

/* A sensible time for an answer: a little under two minutes per mark, at least 3 minutes. It is only a guide. */
export const suggestedMinutes = (marks: number): number => Math.max(3, Math.round(marks * 1.6))

export type Feedback = { score: number; matched: string[]; missed: string[]; structure: string; model: string }
export type Attempt = { id: string; question: string; marks: number; answer: string; score: number; feedback: Feedback; seconds: number; created_at: string }

/* Reads the AI's JSON reply. Returns null when it is not in the expected shape. */
export function parseFeedback(text: string): Feedback | null {
  try {
    const raw = JSON.parse(text) as Partial<Feedback>
    const list = (v: unknown): string[] => (Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [])
    if (typeof raw.score !== 'number' || typeof raw.model !== 'string') return null
    return { score: raw.score, matched: list(raw.matched), missed: list(raw.missed), structure: typeof raw.structure === 'string' ? raw.structure : '', model: raw.model }
  } catch {
    return null
  }
}

/* The student's saved writing attempts, newest first, and a way to save a new one. */
export function useWriting() {
  const { user } = useAuth()
  const [attempts, setAttempts] = useState<Attempt[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [tick, setTick] = useState(0)

  useEffect(() => {
    if (!supabase || !user) return
    const client = supabase
    let cancelled = false
    async function load() {
      const { data, error: e } = await client
        .from('writing_attempts')
        .select('id,question,marks,answer,score,feedback,seconds,created_at')
        .order('created_at', { ascending: false })
        .limit(20)
      if (cancelled) return
      if (e) setError(e.message)
      else {
        setAttempts(data as Attempt[])
        setError(null)
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [user, tick])

  const refresh = useCallback(() => setTick((n) => n + 1), [])

  /* Returns null when it worked, or an error message. */
  async function save(a: { question: string; marks: number; answer: string; feedback: Feedback; seconds: number }): Promise<string | null> {
    if (!supabase) return 'Not signed in'
    const { error: e } = await supabase.from('writing_attempts').insert({
      question: a.question.slice(0, 1000),
      marks: a.marks,
      answer: a.answer.slice(0, 4000),
      score: Math.min(Math.max(a.feedback.score, 0), a.marks),
      feedback: a.feedback,
      seconds: Math.min(Math.max(Math.round(a.seconds), 0), 86400),
    })
    if (e) return e.message
    refresh()
    return null
  }

  /* Returns null when it worked, or an error message. */
  async function remove(id: string): Promise<string | null> {
    if (!supabase) return 'Not signed in'
    const { error: e } = await supabase.from('writing_attempts').delete().eq('id', id)
    if (e) return e.message
    refresh()
    return null
  }

  return { attempts, error, save, remove }
}

/* How many answers the student wrote today and in the last 7 days, for the dashboard. Null until loaded (or when the table is missing). */
export function useWritingStats(): { today: number; week: number } | null {
  const { user } = useAuth()
  const [stats, setStats] = useState<{ today: number; week: number } | null>(null)
  useEffect(() => {
    if (!supabase || !user) return
    let off = false
    const since = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString()
    void supabase
      .from('writing_attempts')
      .select('created_at')
      .gte('created_at', since)
      .limit(500)
      .then(({ data, error: e }) => {
        if (off || e) return
        const rows = (data ?? []) as { created_at: string }[]
        const today = dayKey(new Date())
        setStats({ week: rows.length, today: rows.filter((r) => dayKey(new Date(r.created_at)) === today).length })
      })
    return () => {
      off = true
    }
  }, [user])
  return stats
}