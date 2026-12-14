import { Link } from 'react-router-dom'
import { useLang } from '../i18n/langContext'
import { daysLeft, dueSoon, useAssignments } from '../lib/useAssignments'
import { dueText, useAssignmentAlerts } from '../lib/assignmentAlerts'

/* Dashboard reminder: assignments from any subject that are late or due within 2 days. Shows nothing when there are none. */
export default function AssignmentsDue() {
  const { lang } = useLang()
  const ta = lang === 'ta'
  const { rows } = useAssignments()
  const now = new Date()
  const soon = dueSoon(rows, now)
  useAssignmentAlerts(soon.filter((x) => x.due && daysLeft(x.due, now) <= 1))
  if (soon.length === 0) return null
  return (
    <section className="space-y-2 rounded-2xl border border-line bg-glass p-5 backdrop-blur-md">
      <h2 className="text-lg font-bold">{ta ? 'நெருங்கும் ஒப்படைப்புகள்' : 'Assignments due soon'}</h2>
      <ul className="space-y-2">
        {soon.map((x) => {
          const s = dueText(x.due as string, now, ta)
          const [prog, code] = x.subject_key.replace(/^anna:/, '').split('~')
          return (
            <li key={x.id} className="rounded-xl border border-line bg-glass2 px-3 py-2 text-sm">
              <Link to={code ? `/anna/r2025/${prog}/${code}` : '/anna/r2025'} className="font-semibold hover:underline">
                {x.subject_title || x.subject_key} · {ta ? `ஒப்படைப்பு ${x.n}` : `Assignment ${x.n}`}
              </Link>
              <p className={`text-xs ${s.tone}`}>{s.text}</p>
            </li>
          )
        })}
      </ul>
    </section>
  )
}