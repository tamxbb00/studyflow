import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import Reveal from '../components/Reveal'
import { useLang } from '../i18n/langContext'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/authContext'
import { useIsAdmin } from '../lib/admin'
import PracticeSet from '../components/PracticeSet'

const field = 'w-full rounded-xl border border-line bg-glass2 px-3 py-2 text-sm text-ink outline-none focus:border-ink'
const card = 'space-y-3 rounded-2xl border border-line bg-glass p-5 backdrop-blur-md'
const small = 'btn rounded-xl border border-line bg-glass2 px-4 py-2 text-sm font-semibold text-ink disabled:opacity-50'

type Q = { id: string; user_id: string; unit: number; question: string; source_url: string | null }

const TEXT = {
  en: {
    title: 'Important questions', sub: 'Questions that keep coming in exams. Add the ones you know and vote for the ones that were asked.',
    unit: 'Unit', none: 'No questions in this unit yet. Be the first to add one.', add: 'Add a question', ph: 'Type the question (at least 5 letters)…',
    src: 'Video or source link (optional, https://…)', post: 'Add', asked: 'Asked in exam', del: 'Delete', watch: 'Watch source', loading: 'Loading…',
    note: 'Added by students. Check with your notes and teachers. Please do not paste copyrighted text, add the question in your own words and link the video instead.',
    bank: 'Question bank', mine: 'My practice',
    missing: 'This page needs the database update (016_important_questions.sql).', badlink: 'The link must start with https://',
  },
  ta: {
    title: 'முக்கிய கேள்விகள்', sub: 'தேர்வில் அடிக்கடி வரும் கேள்விகள். உங்களுக்குத் தெரிந்ததைச் சேருங்கள்; கேட்கப்பட்டவற்றுக்கு வாக்களியுங்கள்.',
    unit: 'அலகு', none: 'இந்த அலகில் இன்னும் கேள்விகள் இல்லை. முதலில் சேருங்கள்.', add: 'கேள்வி சேர்', ph: 'கேள்வியை எழுதுங்கள் (குறைந்தது 5 எழுத்துகள்)…',
    src: 'வீடியோ அல்லது மூல இணைப்பு (விருப்பம், https://…)', post: 'சேர்', asked: 'தேர்வில் கேட்கப்பட்டது', del: 'நீக்கு', watch: 'மூலத்தைப் பார்', loading: 'ஏற்றுகிறது…',
    note: 'மாணவர்கள் சேர்த்தவை. உங்கள் குறிப்புகள், ஆசிரியர்களுடன் சரிபாருங்கள். பதிப்புரிமை உள்ள உரையை ஒட்ட வேண்டாம்; உங்கள் சொற்களில் எழுதி வீடியோ இணைப்பைச் சேருங்கள்.',
    bank: 'கேள்வி வங்கி', mine: 'என் பயிற்சி',
    missing: 'இந்தப் பக்கத்துக்கு தரவுத்தள புதுப்பிப்பு (016_important_questions.sql) தேவை.', badlink: 'இணைப்பு https:// இல் தொடங்க வேண்டும்',
  },
}

export default function Important() {
  const { lang } = useLang()
  const s = TEXT[lang === 'ta' ? 'ta' : 'en']
  const { user } = useAuth()
  const isAdmin = useIsAdmin()
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') === 'practice' ? 'practice' : 'bank'
  const setTab = (t: 'bank' | 'practice') => setParams((p) => { const n = new URLSearchParams(p); if (t === 'practice') n.set('tab', 'practice'); else n.delete('tab'); return n }, { replace: true })
  const subject = (params.get('subject') ?? '').slice(0, 120)
  const key = (params.get('key') ?? '').slice(0, 200)
  const [unit, setUnit] = useState(1)
  const [qs, setQs] = useState<Q[] | null>(null)
  const [votes, setVotes] = useState<Record<string, { n: number; mine: boolean }>>({})
  const [broken, setBroken] = useState(false)
  const [text, setText] = useState('')
  const [url, setUrl] = useState('')
  const [err, setErr] = useState('')
  const [busy, setBusy] = useState(false)

  const [tick, setTick] = useState(0)
  const reload = () => setTick((t) => t + 1)

  useEffect(() => {
    if (!supabase || !key) return
    const client = supabase
    let off = false
    void (async () => {
      const { data, error } = await client.from('important_questions').select('id,user_id,unit,question,source_url').eq('subject_key', key).order('created_at', { ascending: false }).limit(500)
      if (off) return
      if (error || !data) { setBroken(true); setQs([]); return }
      const rows = data as Q[]
      const m: Record<string, { n: number; mine: boolean }> = {}
      if (rows.length > 0) {
        const v = await client.from('important_votes').select('question_id,user_id').in('question_id', rows.map((r) => r.id)).limit(20000)
        for (const r of (v.data ?? []) as { question_id: string; user_id: string }[]) {
          const e = (m[r.question_id] ??= { n: 0, mine: false })
          e.n++
          if (r.user_id === user?.id) e.mine = true
        }
      }
      if (off) return
      setQs(rows)
      setVotes(m)
    })()
    return () => { off = true }
  }, [key, user?.id, tick])

  const post = async () => {
    if (!supabase) return
    const link = url.trim()
    if (link && !/^https:\/\/\S+$/i.test(link)) { setErr(s.badlink); return }
    setBusy(true); setErr('')
    const { error } = await supabase.from('important_questions').insert({ subject_key: key, unit, question: text.trim(), source_url: link || null })
    if (error) setErr(s.missing); else { setText(''); setUrl(''); reload() }
    setBusy(false)
  }
  const vote = async (id: string) => {
    if (!supabase || !user) return
    const mine = votes[id]?.mine
    setVotes((m) => ({ ...m, [id]: { n: Math.max(0, (m[id]?.n ?? 0) + (mine ? -1 : 1)), mine: !mine } }))
    if (mine) await supabase.from('important_votes').delete().eq('question_id', id).eq('user_id', user.id)
    else await supabase.from('important_votes').insert({ question_id: id })
  }
  const remove = async (id: string) => {
    if (!supabase) return
    await supabase.from('important_questions').delete().eq('id', id)
    reload()
  }

  const list = (qs ?? []).filter((q) => q.unit === unit).sort((a, b) => (votes[b.id]?.n ?? 0) - (votes[a.id]?.n ?? 0))

  return (
    <div className="mx-auto max-w-2xl space-y-5 pt-4">
      <Reveal type="fade-down">
        <h1 className="text-3xl font-bold">{s.title}</h1>
        {subject && <p className="mt-1 font-semibold">{subject}</p>}
        <p className="mt-1 text-mute">{s.sub}</p>
      </Reveal>
      {key && (
        <div role="tablist" className="flex gap-2">
          {(['bank', 'practice'] as const).map((t) => (
            <button key={t} role="tab" aria-selected={tab === t} type="button" onClick={() => setTab(t)} className={`${small} flex-1 !px-0 ${tab === t ? '!border-ink' : ''}`}>{t === 'bank' ? s.bank : s.mine}</button>
          ))}
        </div>
      )}
      {key && tab === 'practice' && <PracticeSet subjectKey={key} subjectTitle={subject} />}
      {(!key || tab === 'bank') && <>
      <p className="rounded-xl border border-line bg-glass2 p-3 text-sm">{s.note}</p>
      {!key && <p className="text-sm text-mute">Open this page from a subject.</p>}
      {broken && <p role="alert" className="rounded-xl border border-line bg-glass p-4 text-sm">{s.missing}</p>}

      <div role="tablist" className="flex gap-2">
        {[1, 2, 3, 4, 5].map((u) => (
          <button key={u} role="tab" aria-selected={unit === u} type="button" onClick={() => setUnit(u)} className={`${small} flex-1 !px-0 ${unit === u ? '!border-ink' : ''}`}>{s.unit} {u}</button>
        ))}
      </div>

      <section className={card}>
        {qs === null && <p className="text-sm text-mute">{s.loading}</p>}
        {qs !== null && list.length === 0 && <p className="text-sm text-mute">{s.none}</p>}
        <ul className="space-y-3">
          {list.map((q) => (
            <li key={q.id} className="space-y-2 rounded-xl border border-line bg-glass2 p-3">
              <p className="text-sm">{q.question}</p>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <button type="button" onClick={() => void vote(q.id)} aria-pressed={votes[q.id]?.mine ?? false} className={`btn rounded-lg border px-3 py-1.5 font-semibold ${votes[q.id]?.mine ? 'border-ink' : 'border-line'}`}>
                  {votes[q.id]?.mine ? '✓ ' : '▲ '}{s.asked} · {votes[q.id]?.n ?? 0}
                </button>
                {q.source_url && <a href={q.source_url} target="_blank" rel="noopener noreferrer nofollow" className="underline">{s.watch}</a>}
                {(q.user_id === user?.id || isAdmin) && <button type="button" onClick={() => void remove(q.id)} className="ml-auto text-mute underline">{s.del}</button>}
              </div>
            </li>
          ))}
        </ul>
      </section>

      {key && (
        <section className={card}>
          <h2 className="font-semibold">{s.add} · {s.unit} {unit}</h2>
          <textarea rows={3} maxLength={400} value={text} onChange={(e) => setText(e.target.value)} placeholder={s.ph} className={field} />
          <input type="url" inputMode="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder={s.src} className={field} />
          {err && <p role="alert" className="text-xs">{err}</p>}
          <button type="button" disabled={busy || text.trim().length < 5} onClick={() => void post()} className={small}>{s.post}</button>
        </section>
      )}
      </>}
    </div>
  )
}