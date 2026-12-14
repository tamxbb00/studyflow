import { Link } from 'react-router-dom'
import Reveal from '../components/Reveal'
import { useLang } from '../i18n/langContext'
import { useWeekly } from '../lib/useWeekly'

const card = 'rounded-2xl border border-line bg-glass p-5 backdrop-blur-md'

/* The student's week at a glance: streak, minutes per day, and what they finished. */
export default function Weekly() {
  const { t, lang } = useLang()
  const week = useWeekly()
  const weekday = new Intl.DateTimeFormat(lang === 'ta' ? 'ta-IN' : 'en-IN', { weekday: 'short' })

  if (!week) {
    return (
      <div className="mx-auto max-w-3xl pt-4">
        <p className="text-mute">{t('aiReading')}</p>
      </div>
    )
  }

  const top = Math.max(1, ...week.days.map((d) => d.minutes))
  const diff = week.thisWeek - week.lastWeek
  const message = week.activeDays === 0 ? 'weeklyMsg0' : week.activeDays <= 2 ? 'weeklyMsg1' : week.activeDays <= 4 ? 'weeklyMsg2' : 'weeklyMsg3'
  const tiles: [string, string][] = [
    [t('weeklyDays'), `${week.activeDays} / 7`],
    [t('weeklyTasks'), t('weeklyOf', { done: String(week.tasksDone), total: String(week.tasksTotal) })],
    [t('weeklyAnswers'), String(week.answers)],
    [t('weeklyAvg'), week.averagePercent === null ? '–' : `${week.averagePercent}%`],
    [t('weeklyNotes'), String(week.notes)],
  ]

  return (
    <div className="mx-auto max-w-3xl space-y-5 pt-4">
      <Link to="/dashboard" className="backlink text-sm text-mute hover:text-ink">← {t('backToDashboard')}</Link>
      <Reveal type="fade-down">
        <h1 className="text-3xl font-bold">{t('weeklyTitle')}</h1>
        <p className="mt-1 text-mute">{t('weeklySub')}</p>
      </Reveal>

      <Reveal type="fade-up">
        <div className={card}>
          <p className="text-sm text-mute">{t('weeklyStreak')}</p>
          <p className="mt-1 text-5xl font-extrabold">{week.streak}</p>
          <p className="mt-2 text-sm text-mute">{t('weeklyStreakNote')}</p>
          <p className="mt-3 font-semibold">{t(message)}</p>
        </div>
      </Reveal>

      <Reveal type="fade-up" delay={100}>
        <div className={card}>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <p className="font-bold">{t('weeklyMinutes')}: {week.thisWeek}</p>
            <p className="text-sm text-mute">{t('weeklyVsLast', { diff: `${diff >= 0 ? '+' : '−'}${Math.abs(diff)}` })}</p>
          </div>
          <div className="mt-4 flex h-36 items-end gap-2" role="img" aria-label={t('weeklyMinutes')}>
            {week.days.map((d) => (
              <div key={d.key} className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1">
                <span className="text-xs text-mute">{d.minutes > 0 ? d.minutes : ''}</span>
                <div
                  className="w-full rounded-t-lg bg-ink/80"
                  style={{ height: `${d.minutes > 0 ? Math.max(6, (d.minutes / top) * 100) : 2}%`, opacity: d.minutes > 0 ? 1 : 0.25 }}
                  title={`${d.minutes} min`}
                />
              </div>
            ))}
          </div>
          <div className="mt-1 flex gap-2">
            {week.days.map((d) => (
              <span key={d.key} className="min-w-0 flex-1 truncate text-center text-xs text-mute">{weekday.format(d.date)}</span>
            ))}
          </div>
          <p className="mt-3 text-xs text-mute">{t('weeklyDeviceNote')}</p>
        </div>
      </Reveal>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {tiles.map(([label, value], i) => (
          <Reveal key={label} type="fade-up" delay={200 + i * 60}>
            <div className={card}>
              <p className="text-sm text-mute">{label}</p>
              <p className="mt-1 text-2xl font-bold">{value}</p>
            </div>
          </Reveal>
        ))}
      </div>
    </div>
  )
}