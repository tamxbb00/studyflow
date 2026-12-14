import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useLang } from '../i18n/langContext'
import { courseKey, useAnna } from '../lib/useAnna'
import { bduKey, useBdu } from '../lib/useBdu'
import { dayKey } from '../lib/focusLog'
import { isMinorBdu } from '../lib/major'
import { MCQ_TARGET, needsMcq } from '../lib/mcqProgress'
import { useMcqProgress } from '../lib/useMcqProgress'
import { useMine } from '../lib/useMine'

type Row = { key: string; title: string; to: string }
const card = 'space-y-3 rounded-2xl border border-line bg-glass p-5 backdrop-blur-md'
const NOTE_KEY = 'studyflow-mcq-notified'

/* The semester to show: year 1 -> semester 1, year 2 -> semester 3, and so on (same rule as the Subjects page). */
function firstSem(sems: number[], year: string | null): number | undefined {
  const want = year && /^\d$/.test(year) ? (Number(year) - 1) * 2 + 1 : sems[0]
  return sems.find((s) => s >= want) ?? sems[0]
}

/* Dashboard card for Anna University and Bharathidasan students: 4 practice MCQs for every main subject of the current semester,
   which ones are completed, which are pending, and a daily reminder. */
export default function McqProgressPanel() {
  const { lang } = useLang()
  const tx = (en: string, ta: string) => (lang === 'ta' ? ta : en)
  const { answers, get } = useMine()
  const { counts } = useMcqProgress()
  const level = answers.level === 'anna' || answers.level === 'bdu' ? answers.level : ''
  const year = typeof answers.year === 'string' ? answers.year : null
  const anna = useAnna()
  const bdu = useBdu()

  let rows: Row[] = []
  let semester = 0
  if (level === 'anna' && anna) {
    const p = anna.find((x) => x.id === get('annaProgramme'))
    const sem = p ? firstSem(p.semesters.map((s) => s.sem), year) : undefined
    const cur = p?.semesters.find((s) => s.sem === sem)
    if (p && cur) {
      semester = cur.sem
      rows = cur.courses
        .filter((c) => needsMcq(c.title))
        .map((c) => ({ key: `anna:${courseKey(cur.sem, c)}`, title: c.title, to: `/anna/r2025/${p.id}/${courseKey(cur.sem, c)}` }))
    }
  } else if (level === 'bdu' && bdu) {
    const p = [...bdu.programmes, ...bdu.common].find((x) => x.id === get('bduProgramme'))
    const sem = p ? firstSem(p.semesters.map((s) => s.sem), year) : undefined
    const cur = p?.semesters.find((s) => s.sem === sem)
    if (p && cur) {
      semester = cur.sem
      rows = cur.courses
        .map((c, i) => ({ c, i }))
        .filter(({ c }) => !isMinorBdu(c) && needsMcq(c.t))
        .map(({ c, i }) => ({ key: `bdu:${bduKey(cur.sem, i)}`, title: c.t, to: `/bdu/${p.id}/${bduKey(cur.sem, i)}` }))
    }
  }

  const info = rows.map((r) => ({ ...r, done: Math.min(MCQ_TARGET, counts?.[r.key] ?? 0) }))
  const finished = info.filter((r) => r.done >= MCQ_TARGET)
  const pending = info.filter((r) => r.done < MCQ_TARGET)
  const left = pending.reduce((n, r) => n + (MCQ_TARGET - r.done), 0)
  const ready = counts !== null && info.length > 0

  const [perm, setPerm] = useState<string>(() => (typeof Notification === 'undefined' ? 'none' : Notification.permission))

  /* Once a day, while StudyFlow is open and the student allowed notifications, remind them. (A closed website cannot ring.) */
  useEffect(() => {
    if (!ready || left === 0 || perm !== 'granted' || typeof Notification === 'undefined') return
    const today = dayKey(new Date())
    try {
      if (localStorage.getItem(NOTE_KEY) === today) return
      localStorage.setItem(NOTE_KEY, today)
    } catch {
      return
    }
    const title = tx('MCQ practice reminder', 'MCQ பயிற்சி நினைவூட்டல்')
    const options = { body: tx(`${left} practice quizzes left. Start with ${pending[0].title}.`, `${left} பயிற்சி வினாடி வினா மீதம். ${pending[0].title} இல் தொடங்குங்கள்.`), icon: '/icon-192.png', tag: 'mcq-daily' }
    void navigator.serviceWorker?.getRegistration().then((reg) => {
      if (reg) void reg.showNotification(title, options)
      else new Notification(title, options)
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, left, perm])

  if (!ready) return null

  return (
    <section className={card} aria-label={tx('MCQ progress', 'MCQ முன்னேற்றம்')}>
      <h2 className="text-lg font-bold">{tx('MCQ practice', 'MCQ பயிற்சி')} · {tx('Semester', 'பருவம்')} {semester}</h2>
      <p className="text-sm text-mute">
        {tx(`Goal: ${MCQ_TARGET} practice quizzes for each subject.`, `இலக்கு: ஒவ்வொரு பாடத்திற்கும் ${MCQ_TARGET} பயிற்சி வினாடி வினா.`)}{' '}
        {left === 0 ? tx('All done. Great work!', 'அனைத்தும் முடிந்தன. சிறப்பு!') : tx(`${left} left. Balance them across subjects.`, `${left} மீதம். எல்லாப் பாடங்களிலும் சமமாகச் செய்யுங்கள்.`)}
      </p>

      {pending.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-sm font-semibold">{tx('Not completed', 'முடிக்கவில்லை')} ({pending.length})</p>
          <ul className="space-y-1.5">
            {pending.map((r) => (
              <li key={r.key}>
                <Link to={`${r.to}`} className="btn flex items-center justify-between gap-2 rounded-xl border border-line bg-glass2 px-3 py-2 text-sm text-ink">
                  <span>{r.title}</span>
                  <span className="shrink-0 font-semibold">{r.done} / {MCQ_TARGET}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}

      {finished.length > 0 && (
        <div className="space-y-1.5">
          <p className="text-sm font-semibold">{tx('Completed', 'முடிந்தவை')} ({finished.length})</p>
          <ul className="space-y-1">
            {finished.map((r) => (
              <li key={r.key} className="text-sm text-mute">✓ {r.title}</li>
            ))}
          </ul>
        </div>
      )}

      {left > 0 && perm === 'default' && (
        <button
          type="button"
          className="btn rounded-xl border border-line bg-glass2 px-4 py-2 text-sm font-semibold text-ink"
          onClick={() => void Notification.requestPermission().then(setPerm)}
        >
          🔔 {tx('Remind me daily', 'தினமும் நினைவூட்டு')}
        </button>
      )}
      <p className="text-xs text-mute">
        {tx('The reminder shows here every day until the goal is done. A phone notification also appears once a day when you open StudyFlow.', 'இலக்கு முடியும் வரை இந்த நினைவூட்டல் தினமும் இங்கே தெரியும். StudyFlow திறக்கும்போது தினமும் ஒருமுறை அறிவிப்பும் வரும்.')}
      </p>
    </section>
  )
}