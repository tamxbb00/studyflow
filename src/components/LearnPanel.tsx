import { useState } from 'react'
import { useX, type XKey } from '../i18n/extra'
import { findVideos, loadVideoLang, saveVideoLang, youtubeLink, type Video, type VideoLang } from '../lib/videos'

const box = 'space-y-3 rounded-2xl border border-line bg-glass p-5 backdrop-blur-md'
const QUICK: XKey[] = ['lIntro', 'lImportant', 'lPrevious', 'lSolved', 'lRevision']
const LANGS: { id: VideoLang; label: XKey }[] = [
  { id: 'ta', label: 'lTa' },
  { id: 'en', label: 'lEn' },
  { id: 'both', label: 'lBoth' },
]

/* "Watch and learn": finds free YouTube videos for this subject and plays them right here.
   `subject` is the subject name; `topics` are extra topic buttons (for example from the syllabus). */
export default function LearnPanel({ subject, topics = [] }: { subject: string; topics?: string[] }) {
  const x = useX()
  const [lang, setLang] = useState<VideoLang>(loadVideoLang)
  const [text, setText] = useState('')
  const [videos, setVideos] = useState<Video[] | null>(null)
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState<string | null>(null)
  const [playing, setPlaying] = useState<string | null>(null)
  const [last, setLast] = useState('')

  async function search(topic: string) {
    const q = `${subject} ${topic}`.trim()
    setBusy(true)
    setNote(null)
    setPlaying(null)
    setLast(q)
    const r = await findVideos(q, lang)
    setBusy(false)
    if (r.ok) {
      setVideos(r.videos)
      if (r.videos.length === 0) setNote(x('lNone'))
    } else {
      setVideos(null)
      setNote(r.reason === 'limit' ? x('lLimit') : r.reason === 'signin' ? x('lSignin') : r.reason === 'network' ? x('lNetwork') : x('lBusy'))
    }
  }

  function pickLang(v: VideoLang) {
    setLang(v)
    saveVideoLang(v)
  }

  return (
    <section className={box}>
      <div>
        <h2 className="text-lg font-bold">{x('lTitle')}</h2>
        <p className="text-sm text-mute">{x('lSub')}</p>
      </div>

      <div className="flex flex-wrap items-center gap-2" role="group" aria-label={x('lLang')}>
        <span className="text-sm font-semibold">{x('lLang')}</span>
        {LANGS.map((l) => (
          <button key={l.id} type="button" aria-pressed={lang === l.id} onClick={() => pickLang(l.id)} className={`btn rounded-full border px-3 py-1 text-sm ${lang === l.id ? 'border-ink bg-glass2 font-semibold' : 'border-line'}`}>
            {x(l.label)}
          </button>
        ))}
      </div>

      <div>
        <p className="mb-1 text-xs font-semibold text-mute">{x('lQuick')}</p>
        <div className="flex flex-wrap gap-2">
          {[...QUICK.map((k) => x(k)), ...topics].map((c) => (
            <button key={c} type="button" disabled={busy} onClick={() => void search(c)} className="btn rounded-full border border-line bg-glass2 px-3 py-1 text-xs disabled:opacity-50">
              {c}
            </button>
          ))}
        </div>
      </div>

      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          if (text.trim().length >= 2) void search(text.trim())
        }}
      >
        <input value={text} onChange={(e) => setText(e.target.value)} maxLength={80} placeholder={x('lPh')} aria-label={x('lPh')} className="min-w-0 flex-1 rounded-xl border border-line bg-glass2 px-3 py-2 text-sm text-ink" />
        <button type="submit" disabled={busy || text.trim().length < 2} className="btn rounded-xl border border-line bg-glass2 px-4 py-2 text-sm font-semibold disabled:opacity-50">
          {busy ? x('lFinding') : x('lFind')}
        </button>
      </form>

      {note && <p role="status" className="text-sm text-mute">{note}</p>}

      {videos && videos.length > 0 && (
        <ul className="space-y-3">
          {videos.map((v) => (
            <li key={v.id} className="overflow-hidden rounded-xl border border-line bg-glass2">
              {playing === v.id ? (
                <div>
                  <iframe
                    title={v.title}
                    src={`https://www.youtube-nocookie.com/embed/${v.id}?autoplay=1&rel=0`}
                    allow="accelerometer; autoplay; encrypted-media; picture-in-picture"
                    allowFullScreen
                    referrerPolicy="strict-origin-when-cross-origin"
                    className="aspect-video w-full"
                  />
                  <button type="button" onClick={() => setPlaying(null)} className="m-2 text-xs text-mute underline">{x('lClose')}</button>
                </div>
              ) : (
                <button type="button" onClick={() => setPlaying(v.id)} aria-label={`${x('lPlay')}: ${v.title}`} className="flex w-full items-center gap-3 p-2 text-left">
                  {v.thumb && <img src={v.thumb} alt="" loading="lazy" className="h-16 w-28 shrink-0 rounded-lg object-cover" />}
                  <span className="min-w-0">
                    <span className="block break-words text-sm font-semibold">{v.title}</span>
                    <span className="block text-xs text-mute">{x('lBy', { channel: v.channel })}</span>
                  </span>
                </button>
              )}
            </li>
          ))}
        </ul>
      )}

      {(videos || note) && (
        <a href={youtubeLink(last || subject)} target="_blank" rel="noopener noreferrer" className="inline-block text-sm underline">{x('lYt')}</a>
      )}
    </section>
  )
}