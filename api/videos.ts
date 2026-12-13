/* The Learn video finder's server function. It runs on the server (Vite in development, Vercel when deployed), so the keys never reach the browser.

   What it does, in order:
   1. Checks the student is signed in.
   2. Looks in the shared cache (saved results for the same search, kept 30 days). A cached answer costs nothing.
   3. Otherwise counts one use against the student's daily video limit, asks YouTube, and saves the answer in the cache.

   Only safe, embeddable videos are returned (YouTube safe search is set to strict).
   Needs YOUTUBE_API_KEY. The cache needs SUPABASE_SERVICE_ROLE_KEY (server only, never a VITE_ name); without it the finder still works, just without the cache. */

type Req = { method?: string; headers: Record<string, string | string[] | undefined>; body?: unknown }
type Res = { status(code: number): Res; json(body: unknown): void }
type Video = { id: string; title: string; channel: string; thumb: string }

const env = (name: string): string => process.env[name]?.trim() ?? ''
const DAY = 24 * 60 * 60 * 1000
const CACHE_DAYS = 30

function bearer(req: Req): string {
  const h = req.headers.authorization ?? req.headers.Authorization
  const v = Array.isArray(h) ? h[0] : h
  return v?.startsWith('Bearer ') ? v.slice(7) : ''
}

const decode = (s: string): string => s.replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>')

async function readCache(url: string, service: string, key: string): Promise<Video[] | null> {
  if (!service) return null
  try {
    const r = await fetch(`${url}/rest/v1/video_cache?cache_key=eq.${encodeURIComponent(key)}&select=results,fetched_at`, {
      headers: { apikey: service, Authorization: `Bearer ${service}` },
      signal: AbortSignal.timeout(8000),
    })
    if (!r.ok) return null
    const rows = (await r.json()) as { results?: Video[]; fetched_at?: string }[]
    const row = rows[0]
    if (!row?.results || !row.fetched_at) return null
    if (Date.now() - new Date(row.fetched_at).getTime() > CACHE_DAYS * DAY) return null
    return row.results
  } catch {
    return null
  }
}

async function writeCache(url: string, service: string, key: string, results: Video[]): Promise<void> {
  if (!service) return
  try {
    await fetch(`${url}/rest/v1/video_cache`, {
      method: 'POST',
      headers: { apikey: service, Authorization: `Bearer ${service}`, 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates' },
      body: JSON.stringify({ cache_key: key, results, fetched_at: new Date().toISOString() }),
      signal: AbortSignal.timeout(8000),
    })
  } catch {
    /* the cache is only a saver; ignore */
  }
}

export default async function handler(req: Req, res: Res): Promise<void> {
  if (req.method !== 'POST') return void res.status(405).json({ error: 'bad' })

  const url = env('VITE_SUPABASE_URL')
  const anon = env('VITE_SUPABASE_ANON_KEY')
  const ytKey = env('YOUTUBE_API_KEY')
  const service = env('SUPABASE_SERVICE_ROLE_KEY')
  const token = bearer(req)
  if (!url || !anon || !ytKey) {
    console.warn('[videos] VITE_SUPABASE_URL, VITE_SUPABASE_ANON_KEY or YOUTUBE_API_KEY missing')
    return void res.status(503).json({ error: 'unavailable' })
  }
  if (!token) return void res.status(401).json({ error: 'signin' })

  const who = await fetch(`${url}/auth/v1/user`, { headers: { apikey: anon, Authorization: `Bearer ${token}` } }).catch(() => null)
  if (!who || !who.ok) return void res.status(401).json({ error: 'signin' })

  const b = (req.body ?? {}) as { query?: unknown; lang?: unknown }
  const query = typeof b.query === 'string' ? b.query.replace(/\s+/g, ' ').trim().slice(0, 120) : ''
  const lang = b.lang === 'ta' || b.lang === 'en' ? b.lang : 'both'
  if (query.length < 2) return void res.status(400).json({ error: 'bad' })

  const key = `${lang}|${query.toLowerCase()}`
  const cached = await readCache(url, service, key)
  if (cached) return void res.status(200).json({ videos: cached, cached: true })

  const limit = Math.max(1, Number(env('VIDEO_DAILY_LIMIT')) || 20)
  const auth = { apikey: anon, Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }
  const bump = await fetch(`${url}/rest/v1/rpc/bump_ai_usage`, { method: 'POST', headers: auth, body: JSON.stringify({ max_calls: limit, bucket_name: 'video' }) }).catch(() => null)
  if (!bump || !bump.ok) return void res.status(503).json({ error: 'unavailable' })
  if (Number(await bump.json()) < 0) return void res.status(429).json({ error: 'limit' })

  const refund = () => void fetch(`${url}/rest/v1/rpc/refund_ai_usage`, { method: 'POST', headers: auth, body: JSON.stringify({ bucket_name: 'video' }) }).catch(() => null)

  const q = lang === 'ta' ? `${query} tamil` : query
  const params = new URLSearchParams({
    part: 'snippet', type: 'video', maxResults: '5', safeSearch: 'strict', videoEmbeddable: 'true', q, key: ytKey,
  })
  if (lang !== 'both') params.set('relevanceLanguage', lang)
  try {
    const r = await fetch(`https://www.googleapis.com/youtube/v3/search?${params}`, { signal: AbortSignal.timeout(15000) })
    if (!r.ok) {
      console.warn(`[videos] YouTube failed with status ${r.status}`)
      refund()
      return void res.status(503).json({ error: 'unavailable' })
    }
    const data = (await r.json()) as { items?: { id?: { videoId?: string }; snippet?: { title?: string; channelTitle?: string; thumbnails?: { medium?: { url?: string } } } }[] }
    const videos: Video[] = (data.items ?? [])
      .map((i) => ({
        id: i.id?.videoId ?? '',
        title: decode(i.snippet?.title ?? ''),
        channel: decode(i.snippet?.channelTitle ?? ''),
        thumb: i.snippet?.thumbnails?.medium?.url ?? '',
      }))
      .filter((v) => /^[\w-]{11}$/.test(v.id) && v.title)
    if (videos.length > 0) await writeCache(url, service, key, videos)
    return void res.status(200).json({ videos, cached: false })
  } catch (e) {
    console.warn('[videos] YouTube failed:', e instanceof Error ? e.name : 'error')
    refund()
    return void res.status(503).json({ error: 'unavailable' })
  }
}