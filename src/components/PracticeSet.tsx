import { useEffect, useMemo, useRef, useState } from 'react'
import PasteButton from './PasteButton'
import { useLang } from '../i18n/langContext'
import { askAi } from '../lib/askAi'
import { extractText } from '../lib/extractText'
import { ocrBlobs } from '../lib/ocr'
import { findVideos, loadVideoLang, youtubeLink, type Video } from '../lib/videos'
import { QUICK_MARKS, clampMarks, minutesFor, parseExtracted, sortQuestions, usePractice, type MarksFilter, type PQ } from '../lib/practice'

const field = 'w-full rounded-xl border border-line bg-glass2 px-3 py-2 text-sm text-ink outline-none focus:border-ink'
const card = 'space-y-3 rounded-2xl border border-line bg-glass p-5 backdrop-blur-md'
const small = 'btn rounded-xl border border-line bg-glass2 px-4 py-2 text-sm font-semibold text-ink disabled:opacity-50'
const chip = (on: boolean) => `btn rounded-full border px-3 py-1.5 text-xs font-semibold ${on ? 'border-ink bg-glass2' : 'border-line'}`

const TEXT = {
  en: {
    add: 'Add questions', typeQ: 'Type a question…', marks: 'Marks', custom: 'Other', addBtn: 'Add', photo: 'Upload photo or PDF of questions',
    photoHint: 'Photos (several allowed), PDF, Word or text. The questions are read for you. Scanned PDFs: upload photos of the pages instead.',
    reading: 'Reading the questions…', found: 'Questions found. Tick the ones to keep and fix the marks.', noneFound: 'No questions found. Try a clearer photo, or type them.',
    addSel: 'Add selected', cancel: 'Cancel', notes: 'Notes or answers (optional)', notesHint: 'Upload your notes or an answer key. Show answer uses them first.',
    notesBtn: 'Upload notes / answers', notesSaved: 'Notes saved', clear: 'Remove notes', all: 'All', sort: 'Sort by marks', high: 'High to low', low: 'Low to high',
    none: 'No questions yet. Add some above.', done: 'Done', left: 'left', answer: 'Your answer (write here)', answerSheet: 'Upload written answer sheet',
    show: 'Show answer', hide: 'Hide answer', check: 'Check my answer', checking: 'Checking…', score: 'Score', matched: 'Good points', missed: 'Missing points',
    thinking: 'Preparing the answer…', videos: 'Videos to learn this', more: 'Search on YouTube', del: 'Delete', tick: 'Mark as completed',
    test: 'Test mode', testSub: 'Read first, then a timer starts and you write the answers.', how: 'How many questions?', readMin: 'Reading time (minutes)',
    start: 'Start reading', readNow: 'Reading time. Read the questions and the answers.', finishedReading: 'I finished reading, start the test', writeNow: 'Writing time. Close your notes and write.',
    finishTest: 'Finish test', timeUp: 'Time is up', min: 'min', total: 'Test time', exit: 'Back', result: 'Test finished. Compare with the answers and tick the ones you completed.',
    pick: 'Pick', setupFail: 'Add a few questions first.', missing: 'This page needs the database update (017_practice.sql).', full: 'You reached the limit of 300 practice questions.',
    reminder: 'Not ticked yet. They come back on your dashboard as a reminder.', writeTime: 'Writing time (minutes)', sheetRead: 'Answer sheet read. Check the text.',
    ocrFail: 'Could not read that file.', showQ: 'Question', editMarks: 'Marks',
  },
  ta: {
    add: 'கேள்விகளைச் சேர்', typeQ: 'கேள்வியை எழுதுங்கள்…', marks: 'மதிப்பெண்', custom: 'வேறு', addBtn: 'சேர்', photo: 'கேள்விகளின் புகைப்படம் அல்லது PDF பதிவேற்று',
    photoHint: 'புகைப்படங்கள் (பல), PDF, Word அல்லது உரை. கேள்விகள் தானாகப் படிக்கப்படும். ஸ்கேன் PDF என்றால் பக்கங்களின் புகைப்படங்களைப் பதிவேற்றுங்கள்.',
    reading: 'கேள்விகளைப் படிக்கிறது…', found: 'கேள்விகள் கிடைத்தன. வேண்டியவற்றைத் தேர்ந்து மதிப்பெண்ணைச் சரிசெய்யுங்கள்.', noneFound: 'கேள்விகள் கிடைக்கவில்லை. தெளிவான படம் முயலுங்கள் அல்லது தட்டச்சு செய்யுங்கள்.',
    addSel: 'தேர்ந்தவற்றைச் சேர்', cancel: 'ரத்து', notes: 'குறிப்புகள் அல்லது பதில்கள் (விருப்பம்)', notesHint: 'உங்கள் குறிப்புகள் அல்லது விடைக்குறிப்பைப் பதிவேற்றுங்கள். பதிலைக் காட்டு இதை முதலில் பயன்படுத்தும்.',
    notesBtn: 'குறிப்புகள் / பதில்கள் பதிவேற்று', notesSaved: 'குறிப்புகள் சேமிக்கப்பட்டன', clear: 'குறிப்புகளை நீக்கு', all: 'அனைத்தும்', sort: 'மதிப்பெண் வரிசை', high: 'அதிகம் முதல் குறைவு', low: 'குறைவு முதல் அதிகம்',
    none: 'இன்னும் கேள்விகள் இல்லை. மேலே சேருங்கள்.', done: 'முடிந்தது', left: 'மீதம்', answer: 'உங்கள் பதில் (இங்கே எழுதுங்கள்)', answerSheet: 'எழுதிய விடைத்தாளைப் பதிவேற்று',
    show: 'பதிலைக் காட்டு', hide: 'பதிலை மறை', check: 'என் பதிலைச் சரிபார்', checking: 'சரிபார்க்கிறது…', score: 'மதிப்பெண்', matched: 'சரியான புள்ளிகள்', missed: 'விடுபட்ட புள்ளிகள்',
    thinking: 'பதிலைத் தயாரிக்கிறது…', videos: 'இதைக் கற்க வீடியோக்கள்', more: 'YouTube இல் தேடு', del: 'நீக்கு', tick: 'முடித்ததாகக் குறி',
    test: 'தேர்வு முறை', testSub: 'முதலில் படியுங்கள். பிறகு டைமர் தொடங்கும், பதில்களை எழுதுங்கள்.', how: 'எத்தனை கேள்விகள்?', readMin: 'படிக்கும் நேரம் (நிமிடம்)',
    start: 'படிக்கத் தொடங்கு', readNow: 'படிக்கும் நேரம். கேள்விகளையும் பதில்களையும் படியுங்கள்.', finishedReading: 'படித்து முடித்தேன், தேர்வைத் தொடங்கு', writeNow: 'எழுதும் நேரம். குறிப்புகளை மூடிவிட்டு எழுதுங்கள்.',
    finishTest: 'தேர்வை முடி', timeUp: 'நேரம் முடிந்தது', min: 'நிமி', total: 'தேர்வு நேரம்', exit: 'திரும்பு', result: 'தேர்வு முடிந்தது. பதில்களுடன் ஒப்பிட்டு, முடித்தவற்றைக் குறியுங்கள்.',
    pick: 'தேர்வு', setupFail: 'முதலில் சில கேள்விகளைச் சேருங்கள்.', missing: 'இந்தப் பக்கத்துக்கு தரவுத்தள புதுப்பிப்பு (017_practice.sql) தேவை.', full: '300 பயிற்சி கேள்விகள் வரம்பை எட்டிவிட்டீர்கள்.',
    reminder: 'இன்னும் குறிக்கவில்லை. நினைவூட்டலாக டாஷ்போர்டில் மீண்டும் வரும்.', writeTime: 'எழுதும் நேரம் (நிமிடம்)', sheetRead: 'விடைத்தாள் படிக்கப்பட்டது. உரையைச் சரிபாருங்கள்.',
    ocrFail: 'அந்தக் கோப்பைப் படிக்க முடியவில்லை.', showQ: 'கேள்வி', editMarks: 'மதிப்பெண்',
  },
}

type Draft = { question: string; marks: number; keep: boolean }
type Review = { score: number; matched: string[]; missed: string[] }

const mmss = (s: number) => `${Math.floor(Math.max(0, s) / 60)}:${String(Math.max(0, s) % 60).padStart(2, '0')}`

/* Turns files (photos, PDF, Word, text) into plain text. */
async function fileText(files: File[]): Promise<string> {
  const images = files.filter((f) => f.type.startsWith('image/'))
  let text = ''
  for (const f of files) if (!f.type.startsWith('image/')) text += `${await extractText(f).catch(() => '')}\n`
  if (images.length) text += await ocrBlobs(images)
  return text.trim()
}

function AnswerBox({ q, patch, s, notes, lang }: { q: PQ; patch: (id: string, c: Partial<PQ>) => Promise<void>; s: (typeof TEXT)['en']; notes: string; lang: 'en' | 'ta' }) {
  const [val, setVal] = useState(q.my_answer)
  const [busy, setBusy] = useState('')
  const [review, setReview] = useState<Review | null>(null)
  const [msg, setMsg] = useState('')
  const sheet = useRef<HTMLInputElement>(null)
  const rows = Math.min(14, Math.max(3, Math.round(q.marks * 0.9) + 2))

  async function onSheet(files: FileList | null) {
    if (!files?.length) return
    setBusy('sheet')
    setMsg('')
    try {
      const t = await fileText([...files])
      if (!t) setMsg(s.ocrFail)
      else {
        const next = `${val}${val ? '\n' : ''}${t}`.slice(0, 8000)
        setVal(next)
        void patch(q.id, { my_answer: next })
        setMsg(s.sheetRead)
      }
    } catch {
      setMsg(s.ocrFail)
    }
    setBusy('')
  }

  async function check() {
    setBusy('check')
    const r = await askAi({ task: 'review_answer', text: (notes || q.subject_title || q.question).slice(0, 12000), question: q.question, answer: val, marks: q.marks, lang }, { quiet: true })
    if (r.ok) {
      try {
        const j = JSON.parse(r.answer) as { score?: number; matched?: string[]; missed?: string[] }
        setReview({ score: Number(j.score) || 0, matched: j.matched ?? [], missed: j.missed ?? [] })
      } catch {
        setMsg(s.ocrFail)
      }
    }
    setBusy('')
  }

  return (
    <div className="space-y-2">
      <textarea
        rows={rows}
        maxLength={8000}
        value={val}
        onChange={(e) => setVal(e.target.value)}
        onBlur={() => val !== q.my_answer && void patch(q.id, { my_answer: val })}
        placeholder={s.answer}
        aria-label={s.answer}
        className={field}
      />
      <div className="flex flex-wrap gap-2">
        <input ref={sheet} type="file" accept="image/*" multiple capture={undefined} hidden onChange={(e) => { void onSheet(e.target.files); e.target.value = '' }} />
        <button type="button" disabled={busy !== ''} onClick={() => sheet.current?.click()} className={`${small} !px-3 !py-1.5 text-xs`}>{busy === 'sheet' ? s.reading : s.answerSheet}</button>
        <PasteButton accept="image/*,.txt" disabled={busy !== ''} className={`${small} !px-3 !py-1.5 text-xs`} onFiles={(f) => void onSheet(f)} />
        <button type="button" disabled={busy !== '' || val.trim().length < 3} onClick={() => void check()} className={`${small} !px-3 !py-1.5 text-xs`}>{busy === 'check' ? s.checking : s.check}</button>
      </div>
      {msg && <p className="text-xs text-mute">{msg}</p>}
      {review && (
        <div className="space-y-1 rounded-xl border border-line bg-glass2 p-3 text-xs">
          <p className="font-semibold">{s.score}: {review.score}/{q.marks}</p>
          {review.matched.length > 0 && <p>{s.matched}: {review.matched.join(' · ')}</p>}
          {review.missed.length > 0 && <p>{s.missed}: {review.missed.join(' · ')}</p>}
        </div>
      )}
    </div>
  )
}

function QuestionCard({ q, patch, remove, s, notes, lang }: { q: PQ; patch: (id: string, c: Partial<PQ>) => Promise<void>; remove: (id: string) => Promise<void>; s: (typeof TEXT)['en']; notes: string; lang: 'en' | 'ta' }) {
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [videos, setVideos] = useState<Video[] | null>(null)
  const query = `${q.question.slice(0, 90)} ${q.subject_title}`.trim()

  async function reveal() {
    if (show) return setShow(false)
    setShow(true)
    if (!q.answer_key) {
      setBusy(true)
      const r = await askAi({ task: 'model_answer', text: notes.slice(0, 12000), question: q.question, marks: q.marks, lang }, { quiet: true })
      if (r.ok) void patch(q.id, { answer_key: r.answer.slice(0, 6000) })
      setBusy(false)
    }
    if (videos === null) {
      const v = await findVideos(query, loadVideoLang())
      setVideos(v.ok ? v.videos.slice(0, 3) : [])
    }
  }

  return (
    <li className={`space-y-2 rounded-xl border bg-glass2 p-3 ${q.done ? 'border-ink/40' : 'border-line'}`}>
      <div className="flex items-start gap-3">
        <input type="checkbox" checked={q.done} onChange={(e) => void patch(q.id, { done: e.target.checked })} aria-label={s.tick} className="mt-1 h-5 w-5 shrink-0" />
        <div className="min-w-0 flex-1">
          <p className={`text-sm ${q.done ? 'line-through opacity-70' : ''}`}>{q.question}</p>
          <p className="mt-1 text-xs font-semibold text-mute">{q.marks} {s.marks.toLowerCase()} · ~{minutesFor(q.marks)} {s.min}</p>
        </div>
      </div>
      <AnswerBox q={q} patch={patch} s={s} notes={notes} lang={lang} />
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <button type="button" onClick={() => void reveal()} className={`${small} !px-3 !py-1.5 text-xs`}>{show ? s.hide : s.show}</button>
        <button type="button" onClick={() => void remove(q.id)} className="ml-auto text-mute underline">{s.del}</button>
      </div>
      {show && (
        <div className="space-y-2 rounded-xl border border-line bg-glass p-3">
          {busy ? <p className="text-sm text-mute">{s.thinking}</p> : <p className="whitespace-pre-wrap text-sm">{q.answer_key || '—'}</p>}
          <div className="space-y-1.5">
            <p className="text-xs font-semibold">{s.videos}</p>
            <ul className="space-y-1.5">
              {(videos ?? []).map((v) => (
                <li key={v.id}>
                  <a href={`https://www.youtube.com/watch?v=${v.id}`} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2 text-xs underline">
                    {v.thumb && <img src={v.thumb} alt="" loading="lazy" className="h-10 w-16 shrink-0 rounded object-cover" />}
                    <span className="min-w-0">{v.title}<span className="block text-mute no-underline">{v.channel}</span></span>
                  </a>
                </li>
              ))}
            </ul>
            <a href={youtubeLink(query)} target="_blank" rel="noopener noreferrer" className="text-xs underline">{s.more}</a>
          </div>
        </div>
      )}
    </li>
  )
}

/* Test: pick questions, read for a set time, then write with a timer based on marks. */
function TestMode({ rows, patch, s, notes, lang, onExit }: { rows: PQ[]; patch: (id: string, c: Partial<PQ>) => Promise<void>; s: (typeof TEXT)['en']; notes: string; lang: 'en' | 'ta'; onExit: () => void }) {
  const pending = rows.filter((r) => !r.done)
  const pool = pending.length ? pending : rows
  const [n, setN] = useState(Math.min(5, pool.length))
  const [readMin, setReadMin] = useState(10)
  const [phase, setPhase] = useState<'setup' | 'read' | 'write' | 'end'>('setup')
  const [picked, setPicked] = useState<PQ[]>([])
  const [writeMin, setWriteMin] = useState(0)
  const [left, setLeft] = useState(0)

  const endAt = useRef(0)
  const writeMinRef = useRef(0)
  useEffect(() => {
    writeMinRef.current = writeMin
  }, [writeMin])

  useEffect(() => {
    if (phase !== 'read' && phase !== 'write') return
    const id = window.setInterval(() => {
      const remain = Math.ceil((endAt.current - Date.now()) / 1000)
      if (remain > 0) return setLeft(remain)
      if (phase === 'read') {
        endAt.current = Date.now() + Math.max(1, writeMinRef.current) * 60000
        setLeft(Math.max(1, writeMinRef.current) * 60)
        setPhase('write')
      } else {
        setLeft(0)
        setPhase('end')
      }
    }, 500)
    return () => window.clearInterval(id)
  }, [phase])

  function startRead() {
    if (!pool.length) return
    const chosen = sortQuestions(pool, true).slice(0, Math.max(1, n))
    setPicked(chosen)
    setWriteMin(chosen.reduce((sum, q) => sum + minutesFor(q.marks), 0))
    endAt.current = Date.now() + Math.max(1, readMin) * 60000
    setLeft(Math.max(1, readMin) * 60)
    setPhase('read')
  }
  function startWrite() {
    endAt.current = Date.now() + Math.max(1, writeMin) * 60000
    setLeft(Math.max(1, writeMin) * 60)
    setPhase('write')
  }

  if (phase === 'setup')
    return (
      <section className={card}>
        <h2 className="font-semibold">{s.test}</h2>
        <p className="text-sm text-mute">{s.testSub}</p>
        {pool.length === 0 ? <p className="text-sm">{s.setupFail}</p> : (
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="space-y-1 text-sm">{s.how}<input type="number" min={1} max={pool.length} value={n} onChange={(e) => setN(Math.min(pool.length, Math.max(1, Number(e.target.value) || 1)))} className={field} /></label>
            <label className="space-y-1 text-sm">{s.readMin}<input type="number" min={1} max={120} value={readMin} onChange={(e) => setReadMin(Math.min(120, Math.max(1, Number(e.target.value) || 1)))} className={field} /></label>
          </div>
        )}
        <div className="flex gap-2">
          <button type="button" disabled={!pool.length} onClick={startRead} className={small}>{s.start}</button>
          <button type="button" onClick={onExit} className={small}>{s.exit}</button>
        </div>
      </section>
    )

  return (
    <section className={card}>
      <div className="sticky top-0 z-10 -mx-2 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-glass2 px-3 py-2">
        <p className="text-sm font-semibold">{phase === 'read' ? s.readNow : phase === 'write' ? s.writeNow : s.result}</p>
        {phase !== 'end' && <p className="text-xl font-bold tabular-nums" role="timer" aria-live="off">{mmss(left)}</p>}
      </div>
      {phase === 'read' && (
        <>
          <ul className="space-y-2">
            {picked.map((q) => (
              <li key={q.id} className="space-y-1 rounded-xl border border-line bg-glass2 p-3 text-sm">
                <p>{q.question} <span className="text-xs text-mute">({q.marks})</span></p>
                {q.answer_key && <p className="whitespace-pre-wrap text-xs text-mute">{q.answer_key}</p>}
              </li>
            ))}
          </ul>
          <label className="block space-y-1 text-sm">{s.writeTime} · {s.total}
            <input type="number" min={1} max={300} value={writeMin} onChange={(e) => setWriteMin(Math.min(300, Math.max(1, Number(e.target.value) || 1)))} className={field} />
          </label>
          <button type="button" onClick={startWrite} className={small}>{s.finishedReading}</button>
        </>
      )}
      {(phase === 'write' || phase === 'end') && (
        <ul className="space-y-3">
          {picked.map((q) => (
            <li key={q.id} className="space-y-2 rounded-xl border border-line bg-glass2 p-3">
              <p className="text-sm font-semibold">{q.question} <span className="text-xs font-normal text-mute">({q.marks} · ~{minutesFor(q.marks)} {s.min})</span></p>
              <AnswerBox q={q} patch={patch} s={s} notes={notes} lang={lang} />
              {phase === 'end' && (
                <>
                  <p className="whitespace-pre-wrap rounded-lg bg-glass p-2 text-xs">{q.answer_key || '—'}</p>
                  <label className="flex items-center gap-2 text-sm"><input type="checkbox" defaultChecked={q.done} onChange={(e) => void patch(q.id, { done: e.target.checked })} className="h-5 w-5" />{s.tick}</label>
                </>
              )}
            </li>
          ))}
        </ul>
      )}
      {phase === 'write' && <button type="button" onClick={() => setPhase('end')} className={small}>{s.finishTest}</button>}
      {phase === 'end' && <><p className="text-sm font-semibold">{s.timeUp}</p><button type="button" onClick={onExit} className={small}>{s.exit}</button></>}
    </section>
  )
}

/* The student's own practice list for one subject. */
export default function PracticeSet({ subjectKey, subjectTitle }: { subjectKey: string; subjectTitle: string }) {
  const { lang: l } = useLang()
  const lang = l === 'ta' ? 'ta' : 'en'
  const s = TEXT[lang]
  const { rows, notes, broken, add, patch, remove, saveNotes } = usePractice(subjectKey, subjectTitle)
  const [text, setText] = useState('')
  const [marks, setMarks] = useState(3)
  const [custom, setCustom] = useState('')
  const [drafts, setDrafts] = useState<Draft[] | null>(null)
  const [busy, setBusy] = useState('')
  const [msg, setMsg] = useState('')
  const [filter, setFilter] = useState<MarksFilter>('all')
  const [desc, setDesc] = useState(true)
  const [test, setTest] = useState(false)
  const fileRef = useRef<HTMLInputElement>(null)
  const notesRef = useRef<HTMLInputElement>(null)

  const list = useMemo(() => rows ?? [], [rows])
  const marksSeen = useMemo(() => [...new Set(list.map((q) => q.marks))].sort((a, b) => a - b), [list])
  const shown = sortQuestions(filter === 'all' ? list : list.filter((q) => q.marks === filter), desc)
  const pendingCount = list.filter((q) => !q.done).length
  const errText = (e: string) => (e === 'full' ? s.full : s.missing)

  async function addTyped() {
    const m = custom ? clampMarks(Number(custom)) : marks
    const e = await add([{ question: text, marks: m }])
    if (e) setMsg(errText(e))
    else {
      setText('')
      setMsg('')
    }
  }

  async function onQuestionFiles(files: FileList | null) {
    if (!files?.length) return
    setBusy('read')
    setMsg('')
    try {
      const t = await fileText([...files])
      if (t.length < 5) {
        setMsg(s.noneFound)
        setBusy('')
        return
      }
      const r = await askAi({ task: 'extract_questions', text: t.slice(0, 12000), lang }, { quiet: true })
      const found = r.ok ? parseExtracted(r.answer) : []
      if (!found.length) setMsg(s.noneFound)
      else setDrafts(found.map((f) => ({ question: f.question, marks: f.marks || marks, keep: true })))
    } catch {
      setMsg(s.ocrFail)
    }
    setBusy('')
  }

  async function onNotesFiles(files: FileList | null) {
    if (!files?.length) return
    setBusy('notes')
    setMsg('')
    try {
      const t = await fileText([...files])
      if (!t) setMsg(s.ocrFail)
      else {
        await saveNotes(`${notes}${notes ? '\n' : ''}${t}`)
        setMsg(s.notesSaved)
      }
    } catch {
      setMsg(s.ocrFail)
    }
    setBusy('')
  }

  async function addDrafts() {
    const keep = (drafts ?? []).filter((d) => d.keep && d.question.trim().length >= 5)
    const e = await add(keep.map((d) => ({ question: d.question, marks: d.marks })))
    if (e) setMsg(errText(e))
    else setDrafts(null)
  }

  if (test) return <TestMode rows={list} patch={patch} s={s} notes={notes} lang={lang} onExit={() => setTest(false)} />

  return (
    <div className="space-y-5">
      {broken && <p role="alert" className="rounded-xl border border-line bg-glass p-4 text-sm">{s.missing}</p>}

      <section className={card}>
        <h2 className="font-semibold">{s.add}</h2>
        <textarea rows={2} maxLength={600} value={text} onChange={(e) => setText(e.target.value)} placeholder={s.typeQ} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && text.trim().length >= 5) { e.preventDefault(); void addTyped() } }} className={field} />
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-semibold">{s.marks}:</span>
          {QUICK_MARKS.map((m) => <button key={m} type="button" onClick={() => { setMarks(m); setCustom('') }} aria-pressed={!custom && marks === m} className={chip(!custom && marks === m)}>{m}M</button>)}
          <input type="number" inputMode="numeric" min={1} max={20} value={custom} onChange={(e) => setCustom(e.target.value)} placeholder={s.custom} aria-label={s.custom} className={`${field} !w-20 !py-1.5`} />
          <button type="button" disabled={text.trim().length < 5} onClick={() => void addTyped()} className={small}>{s.addBtn}</button>
        </div>
        <div className="space-y-1 border-t border-line pt-3">
          <input ref={fileRef} type="file" accept="image/*,.pdf,.txt,.docx" multiple hidden onChange={(e) => { void onQuestionFiles(e.target.files); e.target.value = '' }} />
          <button type="button" disabled={busy !== ''} onClick={() => fileRef.current?.click()} className={small}>{busy === 'read' ? s.reading : s.photo}</button>
          <PasteButton accept="image/*,.pdf,.txt,.docx" disabled={busy !== ''} className={`${small} ml-2`} onFiles={(f) => void onQuestionFiles(f)} />
          <p className="text-xs text-mute">{s.photoHint}</p>
        </div>
        {msg && <p role="status" className="text-xs">{msg}</p>}
      </section>

      {drafts && (
        <section className={card}>
          <p className="text-sm font-semibold">{s.found}</p>
          <ul className="space-y-2">
            {drafts.map((d, i) => (
              <li key={i} className="space-y-1.5 rounded-xl border border-line bg-glass2 p-3">
                <label className="flex items-start gap-2">
                  <input type="checkbox" checked={d.keep} onChange={(e) => setDrafts(drafts.map((x, j) => (j === i ? { ...x, keep: e.target.checked } : x)))} className="mt-1 h-5 w-5 shrink-0" />
                  <textarea rows={2} maxLength={600} value={d.question} onChange={(e) => setDrafts(drafts.map((x, j) => (j === i ? { ...x, question: e.target.value } : x)))} className={field} />
                </label>
                <label className="flex items-center gap-2 text-xs">{s.editMarks}
                  <input type="number" min={1} max={20} value={d.marks} onChange={(e) => setDrafts(drafts.map((x, j) => (j === i ? { ...x, marks: clampMarks(Number(e.target.value)) } : x)))} className={`${field} !w-20 !py-1`} />
                </label>
              </li>
            ))}
          </ul>
          <div className="flex gap-2">
            <button type="button" onClick={() => void addDrafts()} className={small}>{s.addSel}</button>
            <button type="button" onClick={() => setDrafts(null)} className={small}>{s.cancel}</button>
          </div>
        </section>
      )}

      <section className={card}>
        <h2 className="font-semibold">{s.notes}</h2>
        <p className="text-xs text-mute">{s.notesHint}</p>
        <input ref={notesRef} type="file" accept="image/*,.pdf,.txt,.docx" multiple hidden onChange={(e) => { void onNotesFiles(e.target.files); e.target.value = '' }} />
        <div className="flex flex-wrap gap-2">
          <button type="button" disabled={busy !== ''} onClick={() => notesRef.current?.click()} className={small}>{busy === 'notes' ? s.reading : s.notesBtn}</button>
          <PasteButton accept="image/*,.pdf,.txt,.docx" disabled={busy !== ''} className={small} onFiles={(f) => void onNotesFiles(f)} />
          {notes && <button type="button" onClick={() => void saveNotes('')} className={small}>{s.clear}</button>}
        </div>
        {notes && <p className="line-clamp-2 text-xs text-mute">{notes}</p>}
      </section>

      <section className={card}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-semibold">{pendingCount} {s.left}</h2>
          <button type="button" onClick={() => setTest(true)} className={small}>{s.test}</button>
        </div>
        {pendingCount > 0 && <p className="text-xs text-mute">{s.reminder}</p>}
        <div className="flex flex-wrap items-center gap-2" role="group" aria-label={s.sort}>
          <button type="button" onClick={() => setFilter('all')} aria-pressed={filter === 'all'} className={chip(filter === 'all')}>{s.all}</button>
          {marksSeen.map((m) => <button key={m} type="button" onClick={() => setFilter(m)} aria-pressed={filter === m} className={chip(filter === m)}>{m}M</button>)}
          <button type="button" onClick={() => setDesc(!desc)} className="ml-auto text-xs underline">{s.sort}: {desc ? s.high : s.low}</button>
        </div>
        {rows !== null && shown.length === 0 && <p className="text-sm text-mute">{s.none}</p>}
        <ul className="space-y-3">
          {shown.map((q) => <QuestionCard key={q.id} q={q} patch={patch} remove={remove} s={s} notes={notes} lang={lang} />)}
        </ul>
      </section>
    </div>
  )
}