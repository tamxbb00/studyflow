import { useState } from 'react'
import { useLang } from '../i18n/langContext'
import { useProfile } from '../lib/useProfile'
import { MAX_TASKS_PER_DAY, useTasks } from '../lib/useTasks'
import FocusTimer from './FocusTimer'
import StudyPlan from './StudyPlan'
import { Link } from 'react-router-dom'
import { useDueCards } from '../lib/useDueCards'
import { daysUntil } from '../lib/dates'

const card = 'space-y-3 rounded-2xl border border-line bg-glass p-5 backdrop-blur-md'

/* The top of the dashboard: exam countdown, today's 3 tasks, yesterday's work, and the focus timer. */
export default function TodayPanel() {
  const { t } = useLang()
  const { profile } = useProfile()
  const { today, yesterday, error, add, toggle, remove } = useTasks()
  const { cards: dueCards } = useDueCards()
  const [title, setTitle] = useState('')
  const [message, setMessage] = useState<string | null>(null)

  const answers = (profile?.answers ?? {}) as Record<string, string | undefined>
  const exam = answers.examName?.trim()
  const left = answers.examDate ? daysUntil(answers.examDate) : null

  async function addTask() {
    if (!title.trim()) return
    const problem = await add(title)
    if (problem) setMessage(t('uploadFailed', { message: problem }))
    else {
      setTitle('')
      setMessage(null)
    }
  }

  const doneYesterday = yesterday?.filter((x) => x.done).length ?? 0

  return (
    <div className="space-y-3">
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
      </section>

      <StudyPlan
        answers={answers}
        dueCards={dueCards?.length ?? 0}
        canUseAsTasks={today !== null && today.length === 0}
        onUseAsTasks={async (titles) => {
          for (const title of titles.slice(0, MAX_TASKS_PER_DAY)) await add(title)
        }}
      />

      <section className={card}>
        <h2 className="text-lg font-bold">{t('todayTasks')}</h2>
        {error && <p className="text-sm text-red-400">{t('uploadFailed', { message: error })}</p>}
        {today && today.length === 0 && <p className="text-sm text-mute">{t('tasksEmpty')}</p>}
        <ul className="space-y-2">
          {today?.map((x) => (
            <li key={x.id} className="flex items-center gap-3 rounded-xl border border-line bg-glass2 px-3 py-2">
              <input type="checkbox" checked={x.done} onChange={() => void toggle(x)} aria-label={x.title} className="h-5 w-5 shrink-0" />
              <span className={`min-w-0 flex-1 break-words text-sm ${x.done ? 'text-mute line-through' : ''}`}>{x.title}</span>
              <button type="button" onClick={() => void remove(x)} aria-label={t('deleteFile')} className="text-sm text-mute hover:text-ink">✕</button>
            </li>
          ))}
        </ul>
        {today && today.length < MAX_TASKS_PER_DAY ? (
          <div className="flex gap-2">
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') void addTask()
              }}
              maxLength={120}
              placeholder={t('taskPlaceholder')}
              aria-label={t('taskPlaceholder')}
              className="min-w-0 flex-1 rounded-xl border border-line bg-glass2 px-3 py-2 text-sm text-ink outline-none focus:border-ink"
            />
            <button type="button" disabled={!title.trim()} onClick={() => void addTask()} className="btn rounded-xl border border-line bg-glass2 px-4 py-2 text-sm font-semibold text-ink disabled:opacity-50">
              {t('taskAdd')}
            </button>
          </div>
        ) : (
          today && <p className="text-xs text-mute">{t('tasksFull')}</p>
        )}
        {message && <p className="text-sm text-red-400">{message}</p>}
        {yesterday && yesterday.length > 0 && (
          <p className="text-xs text-mute">{t('yesterdayWork', { done: String(doneYesterday), total: String(yesterday.length) })}</p>
        )}
      </section>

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

      <FocusTimer />
    </div>
  )
}