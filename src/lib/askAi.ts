import { supabase } from './supabase'
import { notify } from './toast'

export type AiTask = 'summary' | 'keypoints' | 'explain' | 'quiz' | 'flashcards' | 'translate' | 'ask' | 'write_question' | 'review_answer' | 'chat' | 'analyse_papers' | 'extract_questions' | 'model_answer'
export type ChatTurn = { role: 'user' | 'assistant'; content: string }
export type AiInput = {
  task: AiTask
  text: string
  question?: string
  /* review_answer: the student's written answer */
  answer?: string
  /* write_question and review_answer: the marks the question is worth (1 to 20) */
  marks?: number
  /* chat: the last few turns */
  history?: ChatTurn[]
  lang: 'en' | 'ta'
}
export type AiResult =
  | { ok: true; answer: string; provider: string; remaining: number }
  | { ok: false; reason: 'signin' | 'limit' | 'unavailable' | 'network' | 'bad' }

/* Sends the text to the StudyFlow server function (/api/ai), which holds the AI keys and picks a model.
   `quiet` skips the green "Answer ready" tick (the chat would show it after every message). Failures always show. */
export async function askAi(input: AiInput, opts: { quiet?: boolean } = {}): Promise<AiResult> {
  const result = await askAiCore(input)
  if (result.ok) {
    if (!opts.quiet) notify('ok', 'answerReady')
  } else notify('fail', result.reason === 'limit' ? 'aiLimit' : result.reason === 'signin' ? 'aiSignin' : result.reason === 'network' ? 'aiNetwork' : result.reason === 'bad' ? 'aiBad' : 'aiUnavailable')
  return result
}

async function askAiCore(input: AiInput): Promise<AiResult> {
  if (!supabase) return { ok: false, reason: 'signin' }
  const { data } = await supabase.auth.getSession()
  const token = data.session?.access_token
  if (!token) return { ok: false, reason: 'signin' }
  try {
    const r = await fetch('/api/ai', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify(input),
    })
    const body = (await r.json().catch(() => null)) as { answer?: string; provider?: string; remaining?: number; error?: string } | null
    if (r.ok && body?.answer) return { ok: true, answer: body.answer, provider: body.provider ?? 'AI', remaining: body.remaining ?? 0 }
    if (r.status === 429) return { ok: false, reason: 'limit' }
    if (r.status === 401) return { ok: false, reason: 'signin' }
    if (r.status === 400) return { ok: false, reason: 'bad' }
    return { ok: false, reason: 'unavailable' }
  } catch {
    return { ok: false, reason: 'network' }
  }
}