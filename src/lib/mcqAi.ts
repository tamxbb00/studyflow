import { supabase } from './supabase'

export type McqQuestion = { n: number; question: string; options: string[]; multi: boolean }
export type McqAnswer = { n: number; choice: number[]; why: string; confidence: number; status: 'sure' | 'single' | 'unsure'; alt: number[] }
export type McqResult =
  | { ok: true; questions: McqQuestion[]; answers: McqAnswer[]; compared: boolean; gemini: 'used' | 'off' | 'age' | 'failed'; link: string; remaining: number }
  | { ok: false; reason: 'signin' | 'limit' | 'unavailable' | 'network' | 'bad' | 'badlink' | 'private' | 'noquestions' }

/* Asks the StudyFlow server (/api/mcq) to read a public Google Form practice quiz (or pasted questions) and suggest answers.
   The AI key stays on the server. */
export async function checkMcq(input: { link?: string; text?: string }): Promise<McqResult> {
  if (!supabase) return { ok: false, reason: 'signin' }
  const { data } = await supabase.auth.getSession()
  const token = data.session?.access_token
  if (!token) return { ok: false, reason: 'signin' }
  try {
    const r = await fetch('/api/mcq', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(input),
    })
    const body = (await r.json().catch(() => null)) as
      | { questions?: McqQuestion[]; answers?: McqAnswer[]; compared?: boolean; gemini?: 'used' | 'off' | 'age' | 'failed'; link?: string; remaining?: number; error?: string }
      | null
    if (r.ok && body?.questions && body.answers) {
      return { ok: true, questions: body.questions, answers: body.answers, compared: body.compared === true, gemini: body.gemini ?? 'off', link: body.link ?? '', remaining: body.remaining ?? 0 }
    }
    if (r.status === 429) return { ok: false, reason: 'limit' }
    if (r.status === 401) return { ok: false, reason: 'signin' }
    if (r.status === 400) return { ok: false, reason: body?.error === 'badlink' ? 'badlink' : 'bad' }
    if (r.status === 422) return { ok: false, reason: body?.error === 'private' ? 'private' : 'noquestions' }
    return { ok: false, reason: 'unavailable' }
  } catch {
    return { ok: false, reason: 'network' }
  }
}