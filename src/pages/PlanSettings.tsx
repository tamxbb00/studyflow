import { useState } from 'react'
import { Link } from 'react-router-dom'
import Reveal from '../components/Reveal'
import TimetableImport from '../components/TimetableImport'
import { useLang } from '../i18n/langContext'
import { useProfile } from '../lib/useProfile'

const field = 'w-full rounded-xl border border-line bg-glass2 px-3 py-2 text-sm text-ink outline-none focus:border-ink'
const card = 'space-y-3 rounded-2xl border border-line bg-glass p-5 backdrop-blur-md'
const TRAVEL = ['0', '15', '30', '45', '60', '90']
const ORDER = [1, 2, 3, 4, 5, 6, 0] // Monday first

/* Things the sign-up did not ask: travel time, tuition, Saturday, and the exam. The plan uses them. */
export default function PlanSettings() {
  const { t, lang } = useLang()
  const { profile, loading, saveAnswers } = useProfile()
  if (loading || !profile) return <p className="pt-6 text-center text-mute">{t('loading')}</p>
  return <Form key={profile.id} answers={profile.answers as Record<string, string | undefined>} save={saveAnswers} t={t} lang={lang} />
}

function Form({
  answers,
  save,
  t,
  lang,
}: {
  answers: Record<string, string | undefined>
  save: (patch: Record<string, unknown>) => Promise<string | null>
  t: ReturnType<typeof useLang>['t']
  lang: 'en' | 'ta'
}) {
  const [travel, setTravel] = useState(answers.travelMinutes ?? '0')
  const [days, setDays] = useState<number[]>((answers.tuitionDays ?? '').split(',').map(Number).filter((d) => Number.isInteger(d) && (answers.tuitionDays ?? '') !== ''))
  const [tStart, setTStart] = useState(answers.tuitionStart ?? '17:00')
  const [tEnd, setTEnd] = useState(answers.tuitionEnd ?? '18:30')
  const [saturday, setSaturday] = useState(answers.saturday ?? 'off')
  const [examName, setExamName] = useState(answers.examName ?? '')
  const [examDate, setExamDate] = useState(answers.examDate ?? '')
  const [message, setMessage] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const dayName = (d: number) => new Intl.DateTimeFormat(lang === 'ta' ? 'ta-IN' : 'en-IN', { weekday: 'short' }).format(new Date(2026, 11, 6 + d))

  async function submit() {
    setBusy(true)
    const problem = await save({ travelMinutes: travel, tuitionDays: days.join(','), tuitionStart: tStart, tuitionEnd: tEnd, saturday, examName: examName.trim(), examDate })
    setBusy(false)
    setMessage(problem ? t('uploadFailed', { message: problem }) : t('saved'))
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5 pt-4">
      <Link to="/dashboard" className="backlink text-sm text-mute hover:text-ink">← {t('backToDashboard')}</Link>
      <Reveal type="fade-down">
        <h1 className="text-3xl font-bold">{t('psTitle')}</h1>
        <p className="mt-1 text-mute">{t('psHint')}</p>
      </Reveal>

      <section className={card}>
        <label className="block space-y-1">
          <span className="text-sm font-semibold">{t('psTravel')}</span>
          <select value={travel} onChange={(e) => setTravel(e.target.value)} className={field}>
            {TRAVEL.map((m) => <option key={m} value={m}>{m} {t('focusMin')}</option>)}
          </select>
        </label>
        <div role="group" aria-label={t('psSaturday')} className="space-y-1">
          <span className="text-sm font-semibold">{t('psSaturday')}</span>
          <div className="flex gap-2">
            {(['off', 'school'] as const).map((v) => (
              <button key={v} type="button" aria-pressed={saturday === v} onClick={() => setSaturday(v)} className={`btn rounded-xl border px-4 py-2 text-sm font-semibold text-ink ${saturday === v ? 'border-ink bg-glass2' : 'border-line bg-glass'}`}>
                {t(v === 'off' ? 'psSatOff' : 'psSatSchool')}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className={card}>
        <div role="group" aria-label={t('psTuition')} className="space-y-2">
          <span className="text-sm font-semibold">{t('psTuition')}</span>
          <div className="flex flex-wrap gap-2">
            {ORDER.map((d) => {
              const on = days.includes(d)
              return (
                <button key={d} type="button" aria-pressed={on} onClick={() => setDays(on ? days.filter((x) => x !== d) : [...days, d])} className={`btn rounded-full border px-3 py-1.5 text-sm font-semibold text-ink ${on ? 'border-ink bg-glass2' : 'border-line bg-glass'}`}>
                  {on ? '✓ ' : ''}{dayName(d)}
                </button>
              )
            })}
          </div>
        </div>
        {days.length > 0 && (
          <div className="grid grid-cols-2 gap-2">
            <label className="space-y-1"><span className="text-xs text-mute">{t('psFrom')}</span><input type="time" value={tStart} onChange={(e) => setTStart(e.target.value)} className={field} /></label>
            <label className="space-y-1"><span className="text-xs text-mute">{t('psTo')}</span><input type="time" value={tEnd} onChange={(e) => setTEnd(e.target.value)} className={field} /></label>
          </div>
        )}
      </section>

      <TimetableImport answers={answers} save={save} />

      <section className={card}>
        <label className="block space-y-1">
          <span className="text-sm font-semibold">{t('psExamName')}</span>
          <input value={examName} onChange={(e) => setExamName(e.target.value)} maxLength={80} placeholder={t('psExamNameHint')} className={field} />
        </label>
        <label className="block space-y-1">
          <span className="text-sm font-semibold">{t('psExamDate')}</span>
          <input type="date" value={examDate} onChange={(e) => setExamDate(e.target.value)} className={field} />
        </label>
        <p className="text-xs text-mute">{t('psExamNote')}</p>
      </section>

      {message && <p className="text-sm text-mute">{message}</p>}
      <button type="button" disabled={busy} onClick={() => void submit()} className="btn rounded-2xl border border-line bg-glass2 px-5 py-3 font-semibold text-ink disabled:opacity-50">{t('saveKeywords')}</button>
    </div>
  )
}