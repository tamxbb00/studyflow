import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Reveal from '../components/Reveal'
import { useLang } from '../i18n/langContext'
import { askAi } from '../lib/askAi'
import { supabase } from '../lib/supabase'
import { notify } from '../lib/toast'
import { MARK_CHOICES, parseFeedback, suggestedMinutes, useWriting, type Feedback } from '../lib/useWriting'

const card = 'space-y-3 rounded-2xl border border-line bg-glass p-5 backdrop-blur-md'
const button = 'btn rounded-xl border border-line bg-glass2 px-4 py-2 text-sm font-semibold text-ink disabled:opacity-50'
const field = 'w-full rounded-xl border border-line bg-glass2 px-4 py-3 text-ink outline-none focus:border-ink'

type NoteOption = { id: string; file_name: string }

const clock = (s: number): string => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

/* Answer-writing practice: pick the marks, get or type a question, write the answer from memory, then see which points you covered and missed, and a model answer.
   The AI only runs when the student taps a button. The score is a practice estimate. */
export default function Writing() {
  const { t, lang } = useLang()
  const { attempts, error, save } = useWriting()
  const [marks, setMarks] = useState<number>(13)
  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useState('')
  const [topic, setTopic] = useState('')
  const [noteId, setNoteId] = useState('')
  const [notes, setNotes] = useState<NoteOption[]>([])
  const [busy, setBusy] = useState<'question' | 'review' | null>(null)
  const [result, setResult] = useState<Feedback | null>(null)
  const [shownMarks, setShownMarks] = useState(13)
  const [startedAt, setStartedAt] = useState<number | null>(null)
  const [elapsed, setElapsed] = useState(0)
  const [message, setMessage] = useState<string | null>(null)

  /* The student's notes that have readable text, so a question can be made from one of them. */
  useEffect(() => {
    if (!supabase) return
    let off = false
    void supabase
      .from('notes')
      .select('id,file_name')
      .not('content', 'is', null)
      .order('created_at', { ascending: false })
      .limit(40)
      .then(({ data }) => {
        if (!off) setNotes((data ?? []) as NoteOption[])
      })
    return () => {
      off = true
    }
  }, [])

  /* The clock starts when the student starts writing and stops when feedback arrives. */
  useEffect(() => {
    if (startedAt === null) return
    const id = window.setInterval(() => setElapsed(Math.floor((Date.now() - startedAt) / 1000)), 1000)
    return () => window.clearInterval(id)
  }, [startedAt])

  /* Up to 6000 characters of the chosen note, used as the study material. */
  async function noteText(): Promise<string> {
    if (!noteId || !supabase) return ''
    const { data } = await supabase.from('notes').select('content').eq('id', noteId).single()
    return ((data as { content: string | null } | null)?.content ?? '').slice(0, 6000)
  }

  function another() {
    setQuestion('')
    setAnswer('')
    setResult(null)
    setStartedAt(null)
    setElapsed(0)
    setMessage(null)
  }

  async function makeQuestion() {
    if (!topic.trim() && !noteId) {
      setMessage(t('writeNeedTopic'))
      return
    }
    setBusy('question')
    setMessage(null)
    const r = await askAi({ task: 'write_question', text: await noteText(), question: topic.trim() || undefined, marks, lang })
    setBusy(null)
    if (r.ok) {
      setQuestion(r.answer.trim())
      setAnswer('')
      setResult(null)
      setStartedAt(null)
      setElapsed(0)
    }
  }

  async function review() {
    const q = question.trim()
    const a = answer.trim()
    if (!q || !a) {
      setMessage(t('writeEmpty'))
      return
    }
    setBusy('review')
    setMessage(null)
    const seconds = startedAt ? Math.floor((Date.now() - startedAt) / 1000) : elapsed
    const r = await askAi({ task: 'review_answer', text: await noteText(), question: q, answer: a, marks, lang }, { quiet: true })
    setBusy(null)
    if (!r.ok) return
    const feedback = parseFeedback(r.answer)
    if (!feedback) {
      notify('fail', 'aiUnavailable')
      return
    }
    setResult(feedback)
    setShownMarks(marks)
    setStartedAt(null)
    setElapsed(seconds)
    const problem = await save({ question: q, marks, answer: a, feedback, seconds })
    if (problem) notify('fail', 'failed', { message: problem })
    else notify('ok', 'saved')
  }

  function onAnswer(value: string) {
    setAnswer(value)
    if (startedAt === null && !result && value.length > 0) setStartedAt(Date.now())
  }

  const words = answer.trim() ? answer.trim().split(/\s+/).length : 0
  const minutes = suggestedMinutes(marks)

  return (
    <div className="mx-auto max-w-2xl space-y-5 pt-4">
      <Link to="/dashboard" className="text-sm text-mute hover:text-ink">← {t('backToDashboard')}</Link>
      <Reveal type="fade-down">
        <h1 className="text-3xl font-bold">{t('writeTitle')}</h1>
        <p className="mt-1 text-mute">{t('writeHint')}</p>
      </Reveal>

      <section className={card}>
        <h2 className="font-bold">{t('writeMarks')}</h2>
        <div className="flex flex-wrap gap-2">
          {MARK_CHOICES.map((m) => (
            <button
              key={m}
              type="button"
              aria-pressed={marks === m}
              onClick={() => setMarks(m)}
              className={`btn rounded-xl border px-4 py-2 text-sm font-semibold text-ink ${marks === m ? 'border-ink bg-glass2' : 'border-line'}`}
            >
              {m}
            </button>
          ))}
        </div>
        <p className="text-sm text-mute">{t('writeSuggested', { min: String(minutes) })}</p>
      </section>

      <section className={card}>
        <label htmlFor="wq" className="font-bold">{t('writeQuestionLabel')}</label>
        <textarea id="wq" rows={3} maxLength={1000} value={question} onChange={(e) => setQuestion(e.target.value)} placeholder={t('writeQuestionPlaceholder')} className={field} />
        <div className="space-y-2 rounded-xl border border-line p-3">
          <p className="text-sm font-semibold">{t('writeMake')}</p>
          <input value={topic} onChange={(e) => setTopic(e.target.value)} maxLength={200} placeholder={t('writeTopicPlaceholder')} aria-label={t('writeTopicPlaceholder')} className={field} />
          {notes.length > 0 && (
            <select value={noteId} onChange={(e) => setNoteId(e.target.value)} aria-label={t('writeFromNote')} className={field}>
              <option value="">{t('writeFromNote')}</option>
              {notes.map((n) => (
                <option key={n.id} value={n.id}>{n.file_name}</option>
              ))}
            </select>
          )}
          <button type="button" disabled={busy !== null} onClick={() => void makeQuestion()} className={button}>
            {busy === 'question' ? t('loading') : t('writeMakeGo')}
          </button>
        </div>
      </section>

      <section className={card}>
        <label htmlFor="wa" className="font-bold">{t('writeAnswerLabel')}</label>
        <textarea id="wa" rows={10} maxLength={4000} value={answer} onChange={(e) => onAnswer(e.target.value)} placeholder={t('writeAnswerPlaceholder')} className={field} />
        <p className="text-xs text-mute">{t('writeWords', { n: String(words) })} · {t('writeTimer', { time: clock(elapsed), min: String(minutes) })}</p>
        {message && <p role="alert" className="text-sm text-red-400">{message}</p>}
        <div className="flex gap-2">
          <button type="button" disabled={busy !== null} onClick={() => void review()} className={button}>
            {busy === 'review' ? t('writeChecking') : t('writeFeedback')}
          </button>
          {(question || answer || result) && <button type="button" disabled={busy !== null} onClick={another} className={button}>{t('writeNew')}</button>}
        </div>
      </section>

      {result && (
        <Reveal type="fade-up">
          <section className={card}>
            <p className="text-xl font-bold">{t('writeEstimate', { score: String(result.score), marks: String(shownMarks) })}</p>
            {result.matched.length > 0 && (
              <div>
                <h3 className="font-semibold">{t('writeMatched')}</h3>
                <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">
                  {result.matched.map((x) => <li key={x}>{x}</li>)}
                </ul>
              </div>
            )}
            {result.missed.length > 0 && (
              <div>
                <h3 className="font-semibold">{t('writeMissed')}</h3>
                <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">
                  {result.missed.map((x) => <li key={x}>{x}</li>)}
                </ul>
              </div>
            )}
            {result.structure && (
              <div>
                <h3 className="font-semibold">{t('writeStructure')}</h3>
                <p className="mt-1 text-sm">{result.structure}</p>
              </div>
            )}
            <details className="rounded-xl border border-line p-3">
              <summary className="cursor-pointer font-semibold">{t('writeModel')}</summary>
              <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed">{result.model}</p>
            </details>
            <p className="text-xs text-mute">{t('writeNotice')}</p>
          </section>
        </Reveal>
      )}

      <section className={card}>
        <h2 className="font-bold">{t('writeHistory')}</h2>
        {error && <p className="text-sm text-red-400">{t('uploadFailed', { message: error })}</p>}
        {!attempts && !error && <p className="text-sm text-mute">{t('loading')}</p>}
        {attempts && attempts.length === 0 && <p className="text-sm text-mute">{t('writeNoHistory')}</p>}
        <ul className="space-y-2">
          {attempts?.map((a) => (
            <li key={a.id} className="flex items-center justify-between gap-3 rounded-xl border border-line px-3 py-2">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{a.question}</p>
                <p className="text-xs text-mute">{a.score} / {a.marks} · {new Date(a.created_at).toLocaleDateString()}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setQuestion(a.question)
                  setAnswer(a.answer)
                  setMarks(a.marks)
                  setResult(a.feedback)
                  setShownMarks(a.marks)
                  setStartedAt(null)
                  setElapsed(a.seconds)
                  setMessage(null)
                }}
                className={button}
              >
                {t('writeView')}
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}