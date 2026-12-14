import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import AnswerPhoto from '../components/AnswerPhoto'
import Reveal from '../components/Reveal'
import WritingHistory from '../components/WritingHistory'
import WritingResult from '../components/WritingResult'
import { useLang } from '../i18n/langContext'
import { askAi } from '../lib/askAi'
import { useAuth } from '../lib/authContext'
import { supabase } from '../lib/supabase'
import { notify } from '../lib/toast'
import { MARK_CHOICES, parseFeedback, suggestedMinutes, useWriting, type Attempt, type Feedback } from '../lib/useWriting'
import { WORD_GUIDE, clock, loadDraft, percent, storeDraft } from '../lib/writingTools'

const card = 'space-y-3 rounded-2xl border border-line bg-glass p-5 backdrop-blur-md'
const button = 'btn rounded-xl border border-line bg-glass2 px-4 py-2 text-sm font-semibold text-ink disabled:opacity-50'
const field = 'w-full rounded-xl border border-line bg-glass2 px-4 py-3 text-ink outline-none focus:border-ink'

type NoteOption = { id: string; file_name: string }

/* Answer-writing practice: pick the marks, get or type a question, write the answer from memory, then see which points you covered and missed, and a model answer.
   The AI only runs when the student taps a button. The score is a practice estimate. */
export default function Writing() {
  const { t, lang } = useLang()
  const tx = (en: string, ta: string) => (lang === 'ta' ? ta : en)
  const { user } = useAuth()
  const userId = user?.id ?? ''
  const { attempts, error, save, remove } = useWriting()
  const [draft] = useState(() => loadDraft(userId)) // what was left unfinished last time
  const [marks, setMarks] = useState<number>(draft?.marks ?? 13)
  const [question, setQuestion] = useState(draft?.question ?? '')
  const [answer, setAnswer] = useState(draft?.answer ?? '')
  const [previous, setPrevious] = useState<number | null>(null)
  const [topic, setTopic] = useState('')
  const [noteId, setNoteId] = useState('')
  const [notes, setNotes] = useState<NoteOption[]>([])
  const [busy, setBusy] = useState<'question' | 'review' | null>(null)
  const [result, setResult] = useState<Feedback | null>(null)
  const [shownMarks, setShownMarks] = useState(13)
  const [startedAt, setStartedAt] = useState<number | null>(null)
  const [elapsed, setElapsed] = useState(draft?.elapsed ?? 0)
  const [message, setMessage] = useState<string | null>(null)
  const [reading, setReading] = useState(false)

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

  /* Keeps the unfinished answer on this device. While feedback or an old answer is shown, the draft is left alone. */
  useEffect(() => {
    if (!result) storeDraft(userId, { question, answer, marks, elapsed })
  }, [userId, question, answer, marks, elapsed, result])

  /* true when there is writing that has not been checked yet, so it is only thrown away after asking. */
  function mayDiscard(): boolean {
    if (result || !answer.trim()) return true
    return window.confirm(tx('Your unchecked answer will be removed. Continue?', 'சரிபார்க்காத உங்கள் பதில் நீக்கப்படும். தொடரவா?'))
  }

  function retry() {
    setAnswer('')
    setResult(null)
    setStartedAt(null)
    setElapsed(0)
    setMessage(null)
    document.getElementById('wa')?.focus()
  }

  function view(a: Attempt) {
    if (!mayDiscard()) return
    storeDraft(userId, null)
    setQuestion(a.question)
    setAnswer(a.answer)
    setMarks(a.marks)
    setResult(a.feedback)
    setShownMarks(a.marks)
    setPrevious(null)
    setStartedAt(null)
    setElapsed(a.seconds)
    setMessage(null)
  }

  async function erase(a: Attempt) {
    if (!window.confirm(tx('Delete this saved answer?', 'இந்தச் சேமித்த பதிலை நீக்கவா?'))) return
    const problem = await remove(a.id)
    if (problem) notify('fail', 'failed', { message: problem })
    else notify('ok', 'deleted')
  }

  /* Up to 6000 characters of the chosen note, used as the study material. */
  async function noteText(): Promise<string> {
    if (!noteId || !supabase) return ''
    const { data } = await supabase.from('notes').select('content').eq('id', noteId).single()
    return ((data as { content: string | null } | null)?.content ?? '').slice(0, 6000)
  }

  function another() {
    if (!mayDiscard()) return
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
    if (!mayDiscard()) return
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
    const before = attempts?.find((x) => x.question === q)
    setPrevious(before ? percent(before.score, before.marks) : null)
    setResult(feedback)
    setShownMarks(marks)
    setStartedAt(null)
    setElapsed(seconds)
    const problem = await save({ question: q, marks, answer: a, feedback, seconds })
    if (problem) notify('fail', 'failed', { message: problem })
    else {
      storeDraft(userId, null)
      notify('ok', 'saved')
    }
  }

  function onAnswer(value: string) {
    setAnswer(value)
    setResult(null) // the old feedback no longer matches the changed answer
    if (startedAt === null && value.length > 0) setStartedAt(Date.now() - elapsed * 1000)
  }

  /* Text read from a photo goes after what is already written. */
  function addText(text: string) {
    setAnswer((current) => (current.trim() ? `${current.trimEnd()}\n${text}` : text).slice(0, 4000))
    setResult(null)
  }

  const words = answer.trim() ? answer.trim().split(/\s+/).length : 0
  const minutes = suggestedMinutes(marks)
  const [low, high] = WORD_GUIDE[marks] ?? [0, 0]
  const late = elapsed > minutes * 60

  return (
    <div className="mx-auto max-w-2xl space-y-5 pt-4">
      <Link to="/dashboard" className="backlink text-sm text-mute hover:text-ink">← {t('backToDashboard')}</Link>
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
        <textarea id="wq" rows={3} maxLength={1000} value={question} readOnly={busy !== null} onChange={(e) => { setQuestion(e.target.value); setResult(null) }} placeholder={t('writeQuestionPlaceholder')} className={field} />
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
        <textarea id="wa" rows={10} maxLength={4000} value={answer} readOnly={busy !== null} onChange={(e) => onAnswer(e.target.value)} placeholder={t('writeAnswerPlaceholder')} className={field} />
        <div className="h-2 overflow-hidden rounded-full bg-glass2" aria-hidden="true">
          <div className="h-full rounded-full bg-[#E58BB0]" style={{ width: `${Math.min(100, high ? (words / low) * 100 : 0)}%` }} />
        </div>
        <p className="text-xs text-mute">
          {t('writeWords', { n: String(words) })} ({tx(`aim for about ${low}–${high}`, `சுமார் ${low}–${high} இலக்கு`)}) ·{' '}
          <span className={late ? 'font-semibold text-red-400' : ''}>{t('writeTimer', { time: clock(elapsed), min: String(minutes) })}</span>
        </p>
        {answer.length >= 3800 && <p className="text-xs text-red-400">{answer.length} / 4000</p>}
        {!result && (question || answer) && <p className="text-xs text-mute">{tx('Draft is saved on this device.', 'வரைவு இந்தச் சாதனத்தில் சேமிக்கப்படுகிறது.')}</p>}
        <AnswerPhoto disabled={busy !== null} onText={addText} onBusy={setReading} />
        {message && <p role="alert" className="text-sm text-red-400">{message}</p>}
        <div className="flex gap-2">
          <button type="button" disabled={busy !== null || reading} onClick={() => void review()} className={button}>
            {busy === 'review' ? t('writeChecking') : t('writeFeedback')}
          </button>
          {(question || answer || result) && <button type="button" disabled={busy !== null || reading} onClick={another} className={button}>{t('writeNew')}</button>}
        </div>
      </section>

      {result && (
        <Reveal type="fade-up">
          <WritingResult key={`${question}-${result.score}-${result.model.length}`} result={result} marks={shownMarks} question={question} previous={previous} onRetry={retry} />
        </Reveal>
      )}

      <WritingHistory attempts={attempts} error={error} disabled={busy !== null || reading} onView={view} onDelete={(a) => void erase(a)} />
    </div>
  )
}