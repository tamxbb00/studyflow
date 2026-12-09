import { useState } from 'react'
import { useLang } from '../i18n/langContext'
import { addCards } from '../lib/cards'
import type { Quiz, QuizQ } from '../lib/study'

const button = 'btn rounded-xl border border-line bg-glass2 px-3 py-1.5 text-sm font-semibold text-ink disabled:opacity-50'

/* A quiz, one question at a time. The answer and the reason show right after each tap. Missed questions can become flashcards. */
export default function QuizRunner({ quiz, source }: { quiz: Quiz; source: string }) {
  const { t } = useLang()
  const [index, setIndex] = useState(0)
  const [picked, setPicked] = useState<number | null>(null)
  const [score, setScore] = useState(0)
  const [missed, setMissed] = useState<QuizQ[]>([])
  const [done, setDone] = useState(false)
  const [saved, setSaved] = useState<string | null>(null)

  const total = quiz.questions.length
  const q = quiz.questions[index]

  function pick(k: number) {
    if (picked !== null || !q) return
    setPicked(k)
    if (k === q.answer) setScore((s) => s + 1)
    else setMissed((m) => [...m, q])
  }

  function next() {
    if (index + 1 >= total) setDone(true)
    else {
      setIndex(index + 1)
      setPicked(null)
    }
  }

  function again() {
    setIndex(0)
    setPicked(null)
    setScore(0)
    setMissed([])
    setDone(false)
    setSaved(null)
  }

  async function saveMissed() {
    const problem = await addCards(
      missed.map((m) => ({ front: m.q, back: `${m.options[m.answer]}${m.why ? ` — ${m.why}` : ''}` })),
      source,
    )
    setSaved(problem ? t('uploadFailed', { message: problem }) : t('cardsSaved'))
  }

  if (done) {
    const percent = Math.round((score / total) * 100)
    return (
      <div className="space-y-3">
        <p className="text-2xl font-bold">{t('quizScore', { score: String(score), total: String(total) })}</p>
        <p className="text-sm text-mute">{percent >= 80 ? t('quizGreat') : percent >= 50 ? t('quizGood') : t('quizKeep')}</p>
        <div className="flex flex-wrap gap-2">
          {missed.length > 0 && !saved && <button type="button" onClick={() => void saveMissed()} className={button}>{t('quizSaveMissed', { count: String(missed.length) })}</button>}
          <button type="button" onClick={again} className={button}>{t('quizAgain')}</button>
        </div>
        {saved && <p className="text-sm text-mute">{saved}</p>}
      </div>
    )
  }
  if (!q) return null

  return (
    <div className="space-y-3">
      <p className="text-xs text-mute">{t('quizProgress', { n: String(index + 1), total: String(total) })}</p>
      <p className="font-semibold">{q.q}</p>
      <div className="space-y-2">
        {q.options.map((o, k) => {
          const right = picked !== null && k === q.answer
          const wrong = picked === k && k !== q.answer
          return (
            <button
              key={k}
              type="button"
              onClick={() => pick(k)}
              disabled={picked !== null}
              className={`btn w-full rounded-xl border px-3 py-2 text-left text-sm ${right ? 'border-green-500 bg-green-500/15' : wrong ? 'border-red-400 bg-red-400/15' : 'border-line bg-glass2'}`}
            >
              {String.fromCharCode(65 + k)}. {o}
            </button>
          )
        })}
      </div>
      {picked !== null && (
        <div className="space-y-2">
          <p className="text-sm">{picked === q.answer ? t('quizRight') : t('quizWrong', { answer: q.options[q.answer] })}</p>
          {q.why && <p className="text-sm text-mute">{q.why}</p>}
          <button type="button" onClick={next} className={button}>{index + 1 >= total ? t('quizFinish') : t('quizNext')}</button>
        </div>
      )}
    </div>
  )
}