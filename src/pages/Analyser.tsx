import { useEffect, useState } from 'react'
import Reveal from '../components/Reveal'
import { useLang } from '../i18n/langContext'
import { useX } from '../i18n/extra'
import { askAi } from '../lib/askAi'
import { parseAnalysis, joinPapers, looksLikePaper, type Analysis } from '../lib/analyser'
import { extractText } from '../lib/extractText'
import { loadNoteText } from '../lib/noteText'
import { ocrBlobs } from '../lib/ocr'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/authContext'
import { notify } from '../lib/toast'
import PasteButton from '../components/PasteButton'

type NoteRow = { id: string; file_name: string; file_path: string; content: string | null }
type Extra = { name: string; text: string }

const box = 'space-y-3 rounded-2xl border border-line bg-glass p-5 backdrop-blur-md'
const field = 'w-full rounded-xl border border-line bg-glass2 px-3 py-2 text-sm text-ink'
const button = 'btn rounded-xl border border-line bg-glass2 px-4 py-2 text-sm font-semibold disabled:opacity-50'
const IMAGE = /\.(png|jpe?g|webp)$/i

/* Question paper analyser: choose saved papers and/or add new ones, and AI shows the topics that repeat and questions that may come again. */
export default function Analyser() {
  const x = useX()
  const { lang } = useLang()
  const { user } = useAuth()
  const [notes, setNotes] = useState<NoteRow[] | null>(null)
  const [picked, setPicked] = useState<Set<string>>(new Set())
  const [extras, setExtras] = useState<Extra[]>([])
  const [subject, setSubject] = useState('')
  const [busy, setBusy] = useState<string | null>(null)
  const [problem, setProblem] = useState<string | null>(null)
  const [result, setResult] = useState<Analysis | null>(null)

  useEffect(() => {
    if (!supabase || !user) return
    let off = false
    void supabase
      .from('notes')
      .select('id,file_name,file_path,content')
      .order('created_at', { ascending: false })
      .limit(200)
      .then(({ data }) => {
        if (off) return
        const rows = (data ?? []) as NoteRow[]
        setNotes(rows)
        setPicked(new Set(rows.filter((r) => looksLikePaper(r.file_name)).slice(0, 5).map((r) => r.id)))
      })
    return () => {
      off = true
    }
  }, [user])

  const suggested = notes?.filter((n) => looksLikePaper(n.file_name)) ?? []
  const others = notes?.filter((n) => !looksLikePaper(n.file_name)) ?? []
  const total = picked.size + extras.length

  const toggle = (id: string) =>
    setPicked((old) => {
      const next = new Set(old)
      if (next.has(id)) next.delete(id)
      else if (next.size + extras.length < 8) next.add(id)
      return next
    })

  async function addFiles(list: FileList | null) {
    if (!list) return
    for (const file of Array.from(list).slice(0, 8)) {
      if (picked.size + extras.length >= 8) break
      setBusy(x('aReading', { name: file.name }))
      let text = ''
      try {
        text = IMAGE.test(file.name) ? await ocrBlobs([file]) : await extractText(file)
      } catch {
        text = ''
      }
      if (text.trim().length < 20) notify('fail', 'failed', { message: x('aNoText', { name: file.name }) })
      else setExtras((old) => [...old, { name: file.name, text }])
    }
    setBusy(null)
  }

  async function analyse() {
    if (total === 0) return void setProblem(x('aNeed'))
    setProblem(null)
    setResult(null)
    setBusy(x('aRunning'))
    const papers: Extra[] = [...extras]
    let skipped = 0
    for (const n of notes?.filter((r) => picked.has(r.id)) ?? []) {
      const text = n.content?.trim() ? n.content : await loadNoteText(n)
      if (text.trim().length < 20) skipped++
      else papers.push({ name: n.file_name, text })
    }
    if (papers.length === 0) {
      setBusy(null)
      return void setProblem(x('aSkipped', { n: skipped }))
    }
    const r = await askAi({ task: 'analyse_papers', text: joinPapers(papers), question: subject.trim() || undefined, lang }, { quiet: true })
    setBusy(null)
    const parsed = r.ok ? parseAnalysis(r.answer) : null
    if (!r.ok) return
    if (!parsed) return void setProblem(x('aFailed'))
    setResult(parsed)
    if (skipped > 0) setProblem(x('aSkipped', { n: skipped }))
  }

  const row = (n: NoteRow) => (
    <li key={n.id}>
      <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-line bg-glass2 px-3 py-2 text-sm">
        <input type="checkbox" checked={picked.has(n.id)} onChange={() => toggle(n.id)} className="h-5 w-5 shrink-0" />
        <span className="min-w-0 break-words">{n.file_name}</span>
      </label>
    </li>
  )

  return (
    <div className="mx-auto max-w-2xl space-y-5 pt-4">
      <Reveal type="fade-down">
        <h1 className="text-3xl font-bold">{x('aTitle')}</h1>
        <p className="mt-1 text-mute">{x('aSub')}</p>
      </Reveal>

      <section className={box}>
        <label className="block space-y-1 text-sm font-semibold">
          {x('aSubject')}
          <input value={subject} onChange={(e) => setSubject(e.target.value)} placeholder={x('aSubjectPh')} maxLength={100} className={`${field} font-normal`} />
        </label>

        <h2 className="text-lg font-bold">{x('aFromNotes')}</h2>
        {notes && notes.length === 0 && <p className="text-sm text-mute">{x('aNoNotes')}</p>}
        {suggested.length > 0 && (
          <>
            <p className="text-xs font-semibold text-mute">{x('aSuggested')}</p>
            <ul className="space-y-2">{suggested.map(row)}</ul>
          </>
        )}
        {others.length > 0 && (
          <details>
            <summary className="cursor-pointer text-sm underline">{x('aAll')} ({others.length})</summary>
            <ul className="mt-2 space-y-2">{others.map(row)}</ul>
          </details>
        )}

        <label className={`${button} inline-block cursor-pointer`}>
          {x('aAdd')}
          <input type="file" multiple className="sr-only" disabled={busy !== null} accept=".pdf,.docx,.pptx,.txt,.png,.jpg,.jpeg,.webp" onChange={(e) => { void addFiles(e.target.files); e.target.value = '' }} />
        </label>
        <PasteButton accept=".pdf,.docx,.pptx,.txt,.png,.jpg,.jpeg,.webp" disabled={busy !== null} className={`${button} ml-2`} onFiles={(f) => void addFiles(f)} />
        {extras.length > 0 && (
          <ul className="space-y-2">
            {extras.map((e, i) => (
              <li key={`${e.name}${i}`} className="flex items-center justify-between gap-2 rounded-xl border border-line bg-glass2 px-3 py-2 text-sm">
                <span className="min-w-0 break-words">{e.name}</span>
                <button type="button" onClick={() => setExtras((old) => old.filter((_, k) => k !== i))} className="shrink-0 text-xs text-mute underline">{x('aRemove')}</button>
              </li>
            ))}
          </ul>
        )}

        <p className="text-xs text-mute">{x('aCount', { n: total })} · {x('aHint')}</p>
        {problem && <p role="alert" className="text-sm text-red-400">{problem}</p>}
        <button type="button" onClick={() => void analyse()} disabled={busy !== null} className={button}>{busy ?? x('aRun')}</button>
      </section>

      {result && (
        <section className={box} aria-live="polite">
          <p className="rounded-xl border border-line bg-glass2 px-3 py-2 text-xs text-mute">{x('aEstimate')}</p>
          <h2 className="text-lg font-bold">{x('aTopics')}</h2>
          <ul className="space-y-2">
            {result.topics.map((t, i) => (
              <li key={i} className="space-y-1 rounded-xl border border-line bg-glass2 px-3 py-2 text-sm">
                <p className="font-semibold">{t.topic}</p>
                <p className="text-xs text-mute">{x('aInPapers', { n: t.papers })}{t.marks.length > 0 ? ` · ${t.marks.join(', ')}` : ''}</p>
                {t.note && <p>{t.note}</p>}
              </li>
            ))}
          </ul>
          {result.likely.length > 0 && (
            <>
              <h2 className="pt-2 text-lg font-bold">{x('aLikely')}</h2>
              <ul className="space-y-2">
                {result.likely.map((q, i) => (
                  <li key={i} className="rounded-xl border border-line bg-glass2 px-3 py-2 text-sm">
                    <p>{q.question}{q.marks > 0 ? ` (${q.marks})` : ''}</p>
                    {q.why && <p className="text-xs text-mute">{q.why}</p>}
                  </li>
                ))}
              </ul>
            </>
          )}
          {result.tips && (
            <>
              <h2 className="pt-2 text-lg font-bold">{x('aTips')}</h2>
              <p className="text-sm">{result.tips}</p>
            </>
          )}
        </section>
      )}
    </div>
  )
}