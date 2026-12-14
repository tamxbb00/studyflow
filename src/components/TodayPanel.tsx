import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useLang } from '../i18n/langContext'
import { daysUntil } from '../lib/dates'
import { nextExam } from '../lib/exams'
import { dayKey } from '../lib/focusLog'
import { useDueCards } from '../lib/useDueCards'
import { useNow } from '../lib/useNow'
import { useProfile } from '../lib/useProfile'
import { useTasks } from '../lib/useTasks'
import { useTodayPlan } from '../lib/useTodayPlan'
import { useWritingStats } from '../lib/useWriting'
import DailyAsk from './DailyAsk'
import FocusTimer from './FocusTimer'
import StudyPlan from './StudyPlan'
import TasksCard from './TasksCard'

const card = 'space-y-3 rounded-2xl border border-line bg-glass p-5 backdrop-blur-md'
const SKIP_KEY = 'studyflow-ask-skip'

/* The top of the dashboard: exam countdown, the daily question, today's plan and tasks with deadlines, revision, and the focus timer. */
export default function TodayPanel() {
  const { t, lang } = useLang()
  const { profile } = useProfile()
  const { today, yesterday, error, add, toggle, remove, moveTomorrow } = useTasks()
  const { cards: dueCards } = useDueCards()
  const writing = useWritingStats()
  const now = useNow(30)
  const [skipped, setSkipped] = useState(() => {
    try {
      return localStorage.getItem(SKIP_KEY) === dayKey(new Date())
    } catch {
      return false
    }
  })

  const answers = (profile?.answers ?? {}) as Record<string, string | undefined>
  const plan = useTodayPlan(answers, dueCards?.length ?? 0, now)
  const coming = nextExam(profile?.answers ?? {}, now)
  const exam = coming.name.trim()
  const left = coming.date ? daysUntil(coming.date) : null

  async function saveDay(items: { title: string; deadline: string }[]): Promise<string | null> {
    for (const item of items) {
      const problem = await add(item.title, item.deadline)
      if (problem) return problem
    }
    return null
  }

  function skipToday() {
    try {
      localStorage.setItem(SKIP_KEY, dayKey(new Date()))
    } catch {
      /* ignore */
    }
    setSkipped(true)
  }

  return (
    <div className="space-y-3 lg:grid lg:grid-cols-2 lg:items-start lg:gap-3 lg:space-y-0">
      <section className={card}>
        <h2 className="text-lg font-bold">{t('examCountdown')}</h2>
        {left === null ? (
          <p className="text-sm text-mute">{t('examNone')}</p>
        ) : left > 0 ? (
          <p><span className="text-3xl font-bold">{left}</span> <span className="text-mute">{t('examDaysTo', { name: exam || t('examYour') })}</span></p>
        ) : left === 0 ? (
          <p className="font-semibold">{t('examToday', { name: exam || t('examYour') })}</p>
        ) : (
          <p className="text-sm text-mute">{t('examPassed', { name: exam || t('examYour') })}</p>
        )}
        <Link to="/plan-settings" className="inline-block text-sm underline">{lang === 'ta' ? 'தேர்வு அட்டவணை படத்தைச் சேர்' : 'Add your exam timetable photo'}</Link>
      </section>

      {today !== null && today.length === 0 && !skipped && <DailyAsk plan={plan} now={now} onSave={saveDay} onSkip={skipToday} />}

      <StudyPlan plan={plan} dueCards={dueCards?.length ?? 0} />

      <TasksCard today={today} yesterday={yesterday} error={error} now={now} add={add} toggle={toggle} remove={remove} moveTomorrow={moveTomorrow} />

      <section className={card}>
        <h2 className="text-lg font-bold">{t('reviseTitle')}</h2>
        {dueCards && dueCards.length > 0 ? (
          <>
            <p className="text-sm">{t('revisionDue', { count: String(dueCards.length) })}</p>
            <Link to="/revise" className="btn inline-block rounded-xl border border-line bg-glass2 px-4 py-2 text-sm font-semibold text-ink">{t('revisionOpen')}</Link>
          </>
        ) : (
          <p className="text-sm text-mute">{t('revisionNone')}</p>
        )}
      </section>

      <section className={card}>
        <h2 className="text-lg font-bold">{t('writeCounterTitle')}</h2>
        {writing && writing.week > 0 ? (
          <p className="text-sm">{t('writeCounterLine', { today: String(writing.today), week: String(writing.week) })}</p>
        ) : (
          <p className="text-sm text-mute">{t('writeCounterNone')}</p>
        )}
        <Link to="/writing" className="btn inline-block rounded-xl border border-line bg-glass2 px-4 py-2 text-sm font-semibold text-ink">{t('writeCounterOpen')}</Link>
      </section>

      <FocusTimer />
    </div>
  )
}