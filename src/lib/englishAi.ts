import { supabase } from './supabase'

export type Passage = { title: string; passage: string; questions: { q: string; options: string[]; answer: number; why: string }[]; remaining: number }
export type Feedback = { level: string; summary: string; strengths: string[]; fixes: { original: string; better: string; why: string }[]; tips: string[]; remaining: number }
export type Fail = { ok: false; reason: 'signin' | 'limit' | 'unavailable' | 'network' | 'bad' }

/* Talks to /api/english (the AI key stays on the server). */
async function call<T>(body: object): Promise<({ ok: true } & T) | Fail> {
  if (!supabase) return { ok: false, reason: 'signin' }
  const { data } = await supabase.auth.getSession()
  const token = data.session?.access_token
  if (!token) return { ok: false, reason: 'signin' }
  try {
    const r = await fetch('/api/english', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` }, body: JSON.stringify(body) })
    if (r.ok) return { ok: true, ...((await r.json()) as T) }
    if (r.status === 429) return { ok: false, reason: 'limit' }
    if (r.status === 401) return { ok: false, reason: 'signin' }
    if (r.status === 400) return { ok: false, reason: 'bad' }
    return { ok: false, reason: 'unavailable' }
  } catch {
    return { ok: false, reason: 'network' }
  }
}

export const newPassage = (level: string, topic: string) => call<Passage>({ mode: 'passage', level, topic })
export const getFeedback = (kind: 'writing' | 'speaking', text: string) => call<Feedback>({ mode: 'feedback', kind, text })