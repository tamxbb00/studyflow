import { supabase } from './supabase'

export type Video = { id: string; title: string; channel: string; thumb: string }
export type VideoLang = 'ta' | 'en' | 'both'
export type VideoResult = { ok: true; videos: Video[] } | { ok: false; reason: 'signin' | 'limit' | 'unavailable' | 'network' }

const KEY = 'studyflow-video-lang'

export function loadVideoLang(): VideoLang {
  try {
    const v = localStorage.getItem(KEY)
    return v === 'ta' || v === 'en' ? v : 'both'
  } catch {
    return 'both'
  }
}

export function saveVideoLang(v: VideoLang): void {
  try {
    localStorage.setItem(KEY, v)
  } catch {
    /* private browsing: it just will not be remembered */
  }
}

export const youtubeLink = (q: string): string => `https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`

/* Asks the StudyFlow server (/api/videos) for safe, embeddable videos. */
export async function findVideos(query: string, lang: VideoLang): Promise<VideoResult> {
  if (!supabase) return { ok: false, reason: 'signin' }
  const { data } = await supabase.auth.getSession()
  const token = data.session?.access_token
  if (!token) return { ok: false, reason: 'signin' }
  try {
    const r = await fetch('/api/videos', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ query, lang }),
    })
    const body = (await r.json().catch(() => null)) as { videos?: Video[] } | null
    if (r.ok && Array.isArray(body?.videos)) return { ok: true, videos: body.videos }
    if (r.status === 429) return { ok: false, reason: 'limit' }
    if (r.status === 401) return { ok: false, reason: 'signin' }
    return { ok: false, reason: 'unavailable' }
  } catch {
    return { ok: false, reason: 'network' }
  }
}