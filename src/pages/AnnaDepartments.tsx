import { useState } from 'react'
import { Link } from 'react-router-dom'
import Reveal from '../components/Reveal'
import { useLang } from '../i18n/langContext'
import { useAnna } from '../lib/useAnna'

/* R-2025: every department / programme, with a search box. */
export default function AnnaDepartments() {
  const { t } = useLang()
  const data = useAnna()
  const [q, setQ] = useState('')

  if (!data) return <p className="pt-6 text-center text-mute">{t('loading')}</p>

  const words = q.toLowerCase().split(/\s+/).filter(Boolean)
  const shown = data.filter((p) => {
    const hay = `${p.name} ${p.faculty}`.toLowerCase()
    return words.every((w) => hay.includes(w))
  })
  const faculties = [...new Set(shown.map((p) => p.faculty))]

  return (
    <div className="mx-auto max-w-2xl space-y-5 pt-4">
      <Link to="/section/anna" className="backlink text-sm text-mute hover:text-ink">← {t('cardAnna')}</Link>
      <Reveal type="fade-down">
        <h1 className="text-3xl font-bold">{t('r2025')}</h1>
        <p className="text-mute">{t('r2025Sub')}</p>
      </Reveal>

      <div className="grid gap-3 sm:grid-cols-2">
        <Link to="/anna/r2025/rules" className="btn block rounded-2xl border border-ink bg-glass p-4 text-ink backdrop-blur-md">
          <p className="font-bold">{t('annaRulesTitle')}</p>
          <p className="text-sm text-mute">{t('annaRulesSub')}</p>
        </Link>
        <Link to="/anna/r2025/common" className="btn block rounded-2xl border border-line bg-glass p-4 text-ink backdrop-blur-md">
          <p className="font-bold">{t('annaCommonTitle')}</p>
          <p className="text-sm text-mute">{t('annaCommonSub')}</p>
        </Link>
      </div>

      <input
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={t('searchDepartment')}
        aria-label={t('searchDepartment')}
        className="w-full rounded-xl border border-line bg-glass2 px-4 py-3 text-ink outline-none focus:border-ink"
      />

      {shown.length === 0 && <p className="text-sm text-mute">{t('noDepartment')}</p>}

      {faculties.map((f) => (
        <section key={f} className="space-y-2">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-mute">{f}</h2>
          <div className="grid gap-2">
            {shown.filter((p) => p.faculty === f).map((p) => (
              <Link key={p.id} to={`/anna/r2025/${p.id}`} className="btn flex items-center justify-between gap-3 rounded-xl border border-line bg-glass px-4 py-3 text-ink backdrop-blur-md">
                <span className="font-semibold">{p.name}</span>
                {p.semesters.length === 0 && <span className="shrink-0 text-xs text-mute">{t('courseListSoon')}</span>}
              </Link>
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}