import { useState } from 'react'
import { useLang } from '../i18n/langContext'
import { defaultDeadline, hoursMinutes, minutesLeft, nowMinutes, taskState } from '../lib/deadline'
import { buildIcs } from '../lib/ics'
import { toMin } from '../lib/plan'
import { useReminders } from '../lib/useReminders'
import { MAX_TASKS_PER_DAY, type Task } from '../lib/useTasks'

const button = 'btn rounded-xl border border-line bg-glass2 px-3 py-1.5 text-sm font-semibold text-ink disabled:opacity-50'

/* Today's tasks, each with a finish-by time. Calm wording: a late task is never a failure, it can be finished now or moved to tomorrow. */
export default function TasksCard({
  today,
  yesterday,
  error,
  now,
  add,
  toggle,
  remove,
  moveTomorrow,
}: {
  today: Task[] | null
  yesterday: Task[] | null
  error: string | null
  now: Date
  add: (title: string, deadline?: string) => Promise<string | null>
  toggle: (t: Task) => Promise<void>
  remove: (t: Task) => Promise<void>
  moveTomorrow: (t: Task) => Promise<void>
}) {
  const { t } = useLang()
  const [title, setTitle] = useState('')
  const [deadline, setDeadline] = useState(() => defaultDeadline(new Date()))
  const [message, setMessage] = useState<string | null>(null)
  const [perm, setPerm] = useState<NotificationPermission | 'none'>(() => (typeof Notification === 'undefined' ? 'none' : Notification.permission))
  const soon = useReminders(today, now)

  async function addTask() {
    if (!title.trim()) return
    const at = toMin(deadline)
    if (at === null || at <= nowMinutes(now)) {
      setMessage(t('askDeadlinePast'))
      return
    }
    const problem = await add(title, deadline)
    if (problem) setMessage(t('uploadFailed', { message: problem }))
    else {
      setTitle('')
      setMessage(null)
      setDeadline(defaultDeadline(new Date()))
    }
  }

  function downloadCalendar() {
    const events = (today ?? [])
      .filter((x) => !x.done && x.deadline)
      .map((x) => {
        const [h, m] = (x.deadline as string).split(':').map(Number)
        const end = new Date(now.getFullYear(), now.getMonth(), now.getDate(), h, m)
        return { title: `${t('taskFinishBy', { time: x.deadline as string })}: ${x.title}`, start: new Date(end.getTime() - 30 * 60000), end }
      })
      .filter((e) => e.end.getTime() > Date.now())
    if (events.length === 0) return
    const url = URL.createObjectURL(new Blob([buildIcs(events)], { type: 'text/calendar' }))
    const a = document.createElement('a')
    a.href = url
    a.download = 'studyflow-today.ics'
    a.click()
    URL.revokeObjectURL(url)
  }

  const doneYesterday = yesterday?.filter((x) => x.done).length ?? 0
  const hasOpenDeadlines = (today ?? []).some((x) => !x.done && x.deadline && (minutesLeft(x.deadline, now) ?? 0) > 0)

  function status(x: Task): { text: string; tone: string } | null {
    const state = taskState(x.done, x.deadline, now)
    if (state === 'done' || state === 'none') return x.deadline ? { text: t('taskBy', { time: x.deadline }), tone: 'text-mute' } : null
    const left = minutesLeft(x.deadline, now) ?? 0
    if (state === 'late') return { text: `${t('taskBy', { time: x.deadline as string })} · ${t('taskLate')}`, tone: 'text-red-400' }
    const { h, m } = hoursMinutes(left)
    const when = h > 0 ? t('taskLeftHM', { h: String(h), m: String(m) }) : t('taskLeftM', { m: String(m) })
    return { text: `${t('taskBy', { time: x.deadline as string })} · ${when}`, tone: state === 'soon' ? 'font-semibold' : 'text-mute' }
  }

  return (
    <section className="space-y-3 rounded-2xl border border-line bg-glass p-5 backdrop-blur-md">
      <h2 className="text-lg font-bold">{t('todayTasks')}</h2>
      {error && <p className="text-sm text-red-400">{t('uploadFailed', { message: error })}</p>}
      {soon.map((x) => (
        <p key={x.id} role="status" className="rounded-xl border border-ink bg-glass2 px-3 py-2 text-sm font-semibold">
          {t('taskReminder', { title: x.title, time: x.deadline ?? '' })}
        </p>
      ))}
      {today && today.length === 0 && <p className="text-sm text-mute">{t('tasksEmpty')}</p>}
      <ul className="space-y-2">
        {today?.map((x) => {
          const s = status(x)
          const late = taskState(x.done, x.deadline, now) === 'late'
          return (
            <li key={x.id} className="space-y-1 rounded-xl border border-line bg-glass2 px-3 py-2">
              <div className="flex items-center gap-3">
                <input type="checkbox" checked={x.done} onChange={() => void toggle(x)} aria-label={x.title} className="h-5 w-5 shrink-0" />
                <span className={`min-w-0 flex-1 break-words text-sm ${x.done ? 'text-mute line-through' : ''}`}>{x.title}</span>
                <button type="button" onClick={() => void remove(x)} aria-label={t('deleteFile')} className="px-3 text-sm text-mute hover:text-ink">✕</button>
              </div>
              {s && <p className={`pl-8 text-xs ${s.tone}`}>{s.text}</p>}
              {late && <button type="button" onClick={() => void moveTomorrow(x)} className={`${button} ml-8`}>{t('taskMoveTomorrow')}</button>}
            </li>
          )
        })}
      </ul>
      {today && today.length < MAX_TASKS_PER_DAY ? (
        <div className="space-y-2">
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
            <input type="time" value={deadline} onChange={(e) => setDeadline(e.target.value)} aria-label={t('askFinishBy')} className="rounded-xl border border-line bg-glass2 px-2 py-2 text-sm text-ink outline-none focus:border-ink" />
            <button type="button" disabled={!title.trim()} onClick={() => void addTask()} className={button}>{t('taskAdd')}</button>
          </div>
        </div>
      ) : (
        today && <p className="text-xs text-mute">{t('tasksFull')}</p>
      )}
      {message && <p className="text-sm text-red-400">{message}</p>}

      {(hasOpenDeadlines || perm === 'default') && (
        <div className="space-y-2 border-t border-line pt-3">
          <div className="flex flex-wrap gap-2">
            {hasOpenDeadlines && <button type="button" onClick={downloadCalendar} className={button}>{t('taskCalendar')}</button>}
            {perm === 'default' && (
              <button type="button" onClick={() => void Notification.requestPermission().then(setPerm)} className={button}>{t('taskAllowReminders')}</button>
            )}
          </div>
          <p className="text-xs text-mute">{t('taskReminderNote')}</p>
        </div>
      )}
      {yesterday && yesterday.length > 0 && <p className="text-xs text-mute">{t('yesterdayWork', { done: String(doneYesterday), total: String(yesterday.length) })}</p>}
    </section>
  )
}