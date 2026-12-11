import { supabase } from './supabase'

export type SortResult =
  | { ok: true; sorted: true; folder: string; confidence: number }
  | { ok: true; sorted: false; confidence: number }
  | { ok: false; reason: 'signin' | 'limit' | 'unavailable' | 'network' | 'bad' }

/* Asks the StudyFlow server (/api/sort) which folder a file belongs in. An AI service decides there; the key never reaches the browser.
   Only the file name, the first 2000 characters of the text and the folder names are sent. */
export async function sortWithAi(file: { name: string; text: string }, folderNames: string[]): Promise<SortResult> {
  if (!supabase) return { ok: false, reason: 'signin' }
  const { data } = await supabase.auth.getSession()
  const token = data.session?.access_token
  if (!token) return { ok: false, reason: 'signin' }
  try {
   const r = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/sort`, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${token}`,
    apikey: import.meta.env.VITE_SUPABASE_ANON_KEY,
  },
      body: JSON.stringify({ fileName: file.name, text: file.text.slice(0, 2000), folders: folderNames }),
    })
    const body = (await r.json().catch(() => null)) as { sorted?: boolean; folder?: string; confidence?: number } | null
    if (r.ok && body) {
      const confidence = typeof body.confidence === 'number' ? body.confidence : 0
      if (body.sorted === true && typeof body.folder === 'string') return { ok: true, sorted: true, folder: body.folder, confidence }
      return { ok: true, sorted: false, confidence }
    }
    if (r.status === 429) return { ok: false, reason: 'limit' }
    if (r.status === 401) return { ok: false, reason: 'signin' }
    if (r.status === 400) return { ok: false, reason: 'bad' }
    return { ok: false, reason: 'unavailable' }
  } catch {
    return { ok: false, reason: 'network' }
  }
}