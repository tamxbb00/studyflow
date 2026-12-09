import { useState } from 'react'
import { useLang } from '../i18n/langContext'
import { askAi, type AiResult, type AiTask } from '../lib/askAi'
import { useAuth } from '../lib/authContext'
import { supabase } from '../lib/supabase'
import type { Key } from '../i18n/translations'
import AiOutput from './AiOutput'

const TASKS: { task: AiTask; label: Key }[] = [
  { task: 'summary', label: 'aiSummary' },
  { task: 'keypoints', label: 'aiKeyPoints' },
  { task: 'explain', label: 'aiExplain' },
  { task: 'quiz', label: 'aiQuiz' },
  { task: 'flashcards', label: 'aiFlashcards' },
  { task: 'translate', label: 'aiTamil' },
]

const chip = 'btn rounded-full border border-line bg-glass2 px-3 py-1.5 text-sm font-semibold text-ink disabled:opacity-50'

type Shown = { task: AiTask; answer: string; provider: string; remaining: number; saved: boolean }

/* The AI pop-up used for a whole note and for selected text: summary, key points, explanation, quiz, flashcards,
   Tamil, or a typed question. Only the text is sent, and only when the student taps a button.
   When it belongs to a saved note, answers are saved, so asking the same thing again is free. */
export default function StudyPanel({
  title,
  subtitle,
  source,
  noteId,
  getText,
  onClose,
}: {
  title: string
  subtitle: string
  source: string
  noteId?: string
  getText: () => Promise<string>
  onClose: () => void
}) {
  const { t, lang } = useLang()
  const { user } = useAuth()
  const [busy, setBusy] = useState(false)
  const [phase, setPhase] = useState<'reading' | 'asking'>('reading')
  const [question, setQuestion] = useState('')
  const [shown, setShown] = useState<Shown | null>(null)
  const [problem, setProblem] = useState<string | null>(null)
  const [copied, setCopied] = useState(false)

  function explain(r: Extract<AiResult, { ok: false }>): string {
    switch (r.reason) {
      case 'limit':
        return t('aiLimit')
      case 'signin':
        return t('aiSignin')
      case 'network':
        return t('aiNetwork')
      case 'bad':
        return t('aiNoText')
      default:
        return t('aiUnavailable')
    }
  }

  async function run(task: AiTask, force = false) {
    if (busy) return
    if (task === 'ask' && !question.trim()) return
    setBusy(true)
    setProblem(null)
    setShown(null)
    setCopied(false)
    const q = task === 'ask' ? question.trim() : ''

    if (!force && noteId && supabase) {
      const { data: saved } = await supabase
        .from('ai_answers')
        .select('answer,provider')
        .eq('note_id', noteId)
        .eq('task', task)
        .eq('lang', lang)
        .eq('question', q)
        .maybeSingle()
      if (saved) {
        setShown({ task, answer: saved.answer as string, provider: (saved.provider as string | null) ?? 'AI', remaining: -1, saved: true })
        setBusy(false)
        return
      }
    }

    setPhase('reading')
    const text = await getText()
    if (!text.trim()) {
      setProblem(t('aiNoText'))
      setBusy(false)
      return
    }
    setPhase('asking')
    const r = await askAi({ task, text, question: task === 'ask' ? question : undefined, lang })
    if (r.ok) {
      setShown({ task, answer: r.answer, provider: r.provider, remaining: r.remaining, saved: false })
      if (noteId && supabase && user) {
        await supabase
          .from('ai_answers')
          .upsert({ user_id: user.id, note_id: noteId, task, lang, question: q, answer: r.answer, provider: r.provider }, { onConflict: 'user_id,note_id,task,lang,question' })
      }
    } else setProblem(explain(r))
    setBusy(false)
  }

  async function copy() {
    if (shown && shown.task !== 'quiz' && shown.task !== 'flashcards') {
      await navigator.clipboard.writeText(shown.answer).catch(() => undefined)
      setCopied(true)
    }
  }

  const plain = shown && shown.task !== 'quiz' && shown.task !== 'flashcards'

  return (
    <div data-no-ask className="fixed inset-0 z-[60] flex items-end justify-center bg-black/60 p-3 sm:items-center" role="dialog" aria-modal="true" aria-label={title}>
      <div className="max-h-[90vh] w-full max-w-xl space-y-3 overflow-y-auto rounded-2xl border border-line bg-[var(--bg)] p-5 text-ink shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-lg font-bold">{title}</h2>
            <p className="line-clamp-2 break-words text-xs text-mute">{subtitle}</p>
          </div>
          <button type="button" onClick={onClose} className={chip}>{t('aiClose')}</button>
        </div>

        <div className="flex flex-wrap gap-2">
          {TASKS.map((x) => (
            <button key={x.task} type="button" disabled={busy} onClick={() => void run(x.task)} className={chip}>{t(x.label)}</button>
          ))}
        </div>

        <div className="flex gap-2">
          <input
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') void run('ask')
            }}
            maxLength={500}
            placeholder={t('aiAskPlaceholder')}
            aria-label={t('aiAskPlaceholder')}
            className="min-w-0 flex-1 rounded-xl border border-line bg-glass2 px-3 py-2 text-sm text-ink outline-none focus:border-ink"
          />
          <button type="button" disabled={busy || !question.trim()} onClick={() => void run('ask')} className={chip}>{t('aiAsk')}</button>
        </div>

        {busy && <p className="text-sm text-mute">{phase === 'reading' ? t('aiReading') : t('aiThinking')}</p>}
        {problem && <p className="text-sm text-red-400">{problem}</p>}

        {shown && (
          <div className="space-y-2">
            <AiOutput key={`${shown.task}-${shown.answer.length}`} task={shown.task} answer={shown.answer} source={source} />
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-mute">
              <span>{shown.saved ? t('aiSavedAnswer') : `${t('aiAnswerBy', { name: shown.provider })} · ${t('aiRemaining', { count: String(shown.remaining) })}`}</span>
              <span className="flex gap-2">
                {shown.saved && <button type="button" disabled={busy} onClick={() => void run(shown.task, true)} className={chip}>{t('aiAskAgain')}</button>}
                {plain && <button type="button" onClick={() => void copy()} className={chip}>{copied ? t('aiCopied') : t('aiCopy')}</button>}
              </span>
            </div>
          </div>
        )}

        <p className="text-xs text-mute">{t('aiNotice')}</p>
      </div>
    </div>
  )
}