import { useState } from 'react'
import { useLang } from '../i18n/langContext'
import { ASSIGNMENTS_PER_SUBJECT, daysLeft, useAssignments } from '../lib/useAssignments'
import { downloadAssignmentCalendar, dueText, useAssignmentAlerts } from '../lib/assignmentAlerts'

const button = 'btn rounded-xl border border-line bg-glass2 px-3 py-1.5 text-sm font-semibold text-ink disabled:opacity-50'

/* The 4 assignments of one subject. The student picks a due date for each and ticks it when it is handed in. */
export default function AssignmentsCard({ subjectKey, subjectTitle }: { subjectKey: string; subjectTitle: string }) {
  const { lang } = useLang()
  const ta = lang === 'ta'
  const { rows, error, save } = useAssignments()
  const now = new Date()
  const [perm, setPerm] = useState<NotificationPermission | 'none'>(() => (typeof Notification === 'undefined' ? 'none' : Notification.permission))
  const mine = (rows ?? []).filter((x) => x.subject_key === subjectKey)
  useAssignmentAlerts(mine.filter((x) => !x.done && x.due && daysLeft(x.due, now) <= 1))

  const doneCount = mine.filter((x) => x.done).length
  const hasDates = mine.some((x) => !x.done && x.due && daysLeft(x.due, now) >= 0)

  return (
    <section className="space-y-3 rounded-2xl border border-line bg-glass p-5 backdrop-blur-md">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-lg font-bold">{ta ? 'ஒப்படைப்புகள் (Assignments)' : 'Assignments'}</h2>
        <span className="text-xs text-mute">{ta ? `${doneCount}/${ASSIGNMENTS_PER_SUBJECT} முடிந்தன` : `${doneCount}/${ASSIGNMENTS_PER_SUBJECT} done`}</span>
      </div>
      <p className="text-xs text-mute">{ta ? 'ஒவ்வொரு ஒப்படைப்புக்கும் கடைசி தேதியைத் தேர்ந்தெடுங்கள். நினைவூட்டல் வரும்.' : 'Pick a due date for each assignment. You get a reminder before it is due.'}</p>
      {error && <p className="text-xs text-red-400">{error}</p>}
      <ul className="space-y-2">
        {Array.from({ length: ASSIGNMENTS_PER_SUBJECT }, (_, i) => i + 1).map((n) => {
          const x = mine.find((r) => r.n === n)
          const due = x?.due ?? ''
          const done = x?.done ?? false
          const s = due && !done ? dueText(due, now, ta) : null
          return (
            <li key={n} className="space-y-1 rounded-xl border border-line bg-glass2 px-3 py-2">
              <div className="flex flex-wrap items-center gap-3">
                <input
                  type="checkbox"
                  checked={done}
                  disabled={rows === null}
                  onChange={() => void save(subjectKey, subjectTitle, n, { done: !done })}
                  aria-label={`Assignment ${n}`}
                  className="h-5 w-5 shrink-0"
                />
                <span className={`min-w-0 flex-1 text-sm ${done ? 'text-mute line-through' : ''}`}>{ta ? `ஒப்படைப்பு ${n}` : `Assignment ${n}`}</span>
                <input
                  type="date"
                  value={due}
                  disabled={rows === null}
                  onChange={(e) => void save(subjectKey, subjectTitle, n, { due: e.target.value || null })}
                  aria-label={ta ? `ஒப்படைப்பு ${n} கடைசி தேதி` : `Assignment ${n} due date`}
                  className="rounded-xl border border-line bg-glass2 px-2 py-1 text-sm text-ink outline-none focus:border-ink"
                />
              </div>
              {s && <p className={`pl-8 text-xs ${s.tone}`}>{s.text}</p>}
            </li>
          )
        })}
      </ul>
      {(hasDates || perm === 'default') && (
        <div className="flex flex-wrap gap-2 border-t border-line pt-3">
          {hasDates && (
            <button type="button" onClick={() => downloadAssignmentCalendar(mine)} className={button}>
              {ta ? 'என் நாட்காட்டியில் சேர்' : 'Add to my calendar'}
            </button>
          )}
          {perm === 'default' && (
            <button type="button" onClick={() => void Notification.requestPermission().then(setPerm)} className={button}>
              {ta ? 'நினைவூட்டல்களை அனுமதி' : 'Allow reminders'}
            </button>
          )}
        </div>
      )}
    </section>
  )
}