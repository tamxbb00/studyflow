import { Link } from 'react-router-dom'
import Reveal from '../components/Reveal'
import { useLang } from '../i18n/langContext'

/* Anna University: pick the regulation. Only R-2025 has data so far. */
export default function AnnaRegulations() {
  const { t } = useLang()
  const soon = [
    { title: t('r2023'), sub: t('r2023Sub') },
    { title: t('r2021'), sub: t('r2021Sub') },
  ]

  return (
    <div className="mx-auto max-w-2xl space-y-5 pt-4">
      <Reveal type="fade-down">
        <h1 className="text-3xl font-bold">{t('cardAnna')}</h1>
        <p className="mt-1 text-mute">{t('regulationTitle')}</p>
        <p className="mt-1 text-sm text-mute">{t('regulationHint')}</p>
      </Reveal>
      <div className="grid gap-3 sm:grid-cols-2">
        <Link to="/anna/r2025" className="btn block rounded-2xl border border-ink bg-glass p-5 text-ink backdrop-blur-md">
          <p className="text-lg font-bold">{t('r2025')}</p>
          <p className="mt-1 text-sm text-mute">{t('r2025Sub')}</p>
        </Link>
        {soon.map((s) => (
          <div key={s.title} className="rounded-2xl border border-line bg-glass p-5 opacity-60 backdrop-blur-md">
            <p className="text-lg font-bold">{s.title}</p>
            <p className="mt-1 text-sm text-mute">{s.sub}</p>
            <p className="mt-2 text-xs font-semibold">{t('comingSoonTitle')}</p>
          </div>
        ))}
      </div>
      <Link to="/dashboard" className="btn inline-block rounded-2xl border border-line bg-glass2 px-5 py-3 text-sm font-semibold text-ink">
        {t('backToDashboard')}
      </Link>
    </div>
  )
}