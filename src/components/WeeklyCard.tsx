import { Link } from 'react-router-dom'
import { useLang } from '../i18n/langContext'
import { useWeekly } from '../lib/useWeekly'

/* A Dashboard card that opens the weekly report and shows the current streak. */
export default function WeeklyCard() {
  const { t } = useLang()
  const week = useWeekly()
  return (
    <Link to="/weekly" className="btn block rounded-2xl border border-line bg-glass p-5 text-ink backdrop-blur-md">
      <p className="text-lg font-bold">{t('weeklyDashTitle')}</p>
      <p className="mt-1 text-sm text-mute">
        {week ? `${t('weeklyStreak')}: ${week.streak}` : t('weeklyDashSub')}
      </p>
    </Link>
  )
}