import { Link } from 'react-router-dom'
import { useLang } from '../i18n/langContext'
import { fmt, type Plan } from '../lib/plan'

/* Today's timetable. It is made fresh every time, so a missed day never leaves an old plan:
   time that has gone is skipped and the rest of today is planned again. */
export default function StudyPlan({ plan, dueCards }: { plan: Plan; dueCards: number }) {
  const { t } = useLang()
  return (
    <section className="space-y-3 rounded-2xl border border-line bg-glass p-5 backdrop-blur-md">
      <h2 className="text-lg font-bold">{t('planTitle')}</h2>
      {plan.blocks.length === 0 ? (
        <p className="text-sm text-mute">{t('planNoTime')}</p>
      ) : (
        <ul className="space-y-2">
          {plan.blocks.map((b) => (
            <li key={`${b.kind}-${b.from}`} className="flex items-baseline gap-3 rounded-xl border border-line bg-glass2 px-3 py-2">
              <span className="shrink-0 text-sm font-semibold tabular-nums">{fmt(b.from)}–{fmt(b.to)}</span>
              {b.kind === 'revise' ? (
                <Link to="/revise" className="min-w-0 flex-1 text-sm underline">{t('planRevise', { count: String(dueCards) })}</Link>
              ) : b.kind === 'tuition' ? (
                <span className="min-w-0 flex-1 text-sm text-mute">{t('planTuition')}</span>
              ) : (
                <span className="min-w-0 flex-1 break-words text-sm">
                  {b.subject ?? t('planStudyGeneric')}
                  {b.hard && <span className="ml-2 text-xs text-mute">{plan.examSubject === b.subject ? t('planExam') : t('planHard')}</span>}
                </span>
              )}
            </li>
          ))}
        </ul>
      )}
      <p className="text-xs text-mute">
        {plan.freeDay ? t('planFreeDay') : t('planSchoolDay')} {plan.examDays !== null && plan.examDays >= 0 && plan.examDays <= 30 ? t('planExamBoost') : ''} {t('planNote')}
      </p>
      <Link to="/plan-settings" className="inline-block text-sm underline">{t('planSettingsLink')}</Link>
    </section>
  )
}