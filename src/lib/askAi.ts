import { supabase } from './supabase'
import { notify } from './toast'

export type AiTask = 'summary' | 'keypoints' | 'explain' | 'quiz' | 'flashcards' | 'translate' | 'ask'
export type AiResult =
  | { ok: true; answer: string; provider: string; remaining: number }
  | { ok: false; reason: 'signin' | 'limit' | 'unavailable' | 'network' | 'bad' }

/* Sends the text to the StudyFlow server function (/api/ai), which holds the AI keys and picks a model. */
export async function askAi(input: { task: AiTask; text: string; question?: string; lang: 'en' | 'ta' }): Promise<AiResult> {
  const result = await askAiCore(input)
  if (result.ok) notify('ok', 'answerReady')
  else notify('fail', result.reason === 'limit' ? 'aiLimit' : result.reason === 'signin' ? 'aiSignin' : result.reason === 'network' ? 'aiNetwork' : result.reason === 'bad' ? 'aiBad' : 'aiUnavailable')
  return result
}

async function askAiCore(input: { task: AiTask; text: string; question?: string; lang: 'en' | 'ta' }): Promise<AiResult> {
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