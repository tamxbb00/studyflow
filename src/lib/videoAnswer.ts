import { supabase } from './supabase'

export type VideoAnswer = { n: number; found: boolean; answer: string }
export type VideoAnswerResult =
  | { ok: true; answers: VideoAnswer[]; via: 'video' | 'transcript' }
  | { ok: false; reason: 'signin' | 'limit' | 'badlink' | 'no_video' | 'network' | 'unavailable' }

/* Sends YouTube links and exam questions to /api/video-answer. The AI answers each question from what the video teaches. */
export async function answersFromVideo(links: string[], questions: { q: string; marks: number }[], lang: 'en' | 'ta'): Promise<VideoAnswerResult> {
  if (!supabase) return { ok: false, reason: 'signin' }
  const { data } = await supabase.auth.getSession()
  const token = data.session?.access_token
  if (!token) return { ok: false, reason: 'signin' }
  try {
    const r = await fetch('/api/video-answer', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ links, questions, lang }),
    })
    const body = (await r.json().catch(() => null)) as { answers?: VideoAnswer[]; via?: 'video' | 'transcript'; error?: string } | null
    if (r.ok && body?.answers) return { ok: true, answers: body.answers, via: body.via ?? 'video' }
    if (r.status === 429) return { ok: false, reason: 'limit' }
    if (r.status === 401) return { ok: false, reason: 'signin' }
    if (body?.error === 'badlink') return { ok: false, reason: 'badlink' }
    if (body?.error === 'no_video') return { ok: false, reason: 'no_video' }
    return { ok: false, reason: 'unavailable' }
  } catch {
    return { ok: false, reason: 'network' }
  }
}