import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom'
import Reveal from '../components/Reveal'
import { useLang } from '../i18n/langContext'
import { courseKey, useAnna } from '../lib/useAnna'

/* One programme: choose a semester and see its courses. */
export default function AnnaProgramme() {
  const { t } = useLang()
  const { prog = '' } = useParams()
  const [params, setParams] = useSearchParams()
  const data = useAnna()

  if (!data) return <p className="pt-6 text-center text-mute">{t('loading')}</p>
  const p = data.find((x) => x.id === prog)
  if (!p) return <Navigate to="/anna/r2025" replace />

  const wanted = Number(params.get('sem'))
  const current = p.semesters.find((s) => s.sem === wanted) ?? p.semesters[0]

  return (
    <div className="mx-auto max-w-2xl space-y-5 pt-4">
      <Link to="/anna/r2025" className="text-sm text-mute hover:text-ink">← {t('backToDepartments')}</Link>
      <Reveal type="fade-down">
        <h1 className="text-2xl font-bold">{p.name}</h1>
        <p className="text-sm text-mute">{p.faculty} · {t('r2025')}</p>
      </Reveal>

      {p.semesters.length === 0 && <p className="text-sm text-mute">{t('noSemesters')}</p>}

      {p.semesters.length > 0 && (
        <div role="group" aria-label={t('semesterLabel')} className="flex flex-wrap gap-2">
          {p.semesters.map((s) => (
            <button
              key={s.sem}
              type="button"
              aria-pressed={current?.sem === s.sem}
              onClick={() => setParams({ sem: String(s.sem) }, { replace: true })}
              className={`btn rounded-full border px-4 py-2 text-sm font-semibold text-ink ${
                current?.sem === s.sem ? 'border-ink bg-glass2' : 'border-line bg-glass'
              }`}
            >
              {t('semesterLabel')} {s.sem}
            </button>
          ))}
        </div>
      )}

      {current && (
        <div className="space-y-2">
          {current.courses.map((c) => (
            <Link
              key={courseKey(current.sem, c)}
              to={`/anna/r2025/${p.id}/${courseKey(current.sem, c)}`}
              className="btn block rounded-xl border border-line bg-glass px-4 py-3 text-ink backdrop-blur-md"
            >
              <p className="font-semibold">{c.title}</p>
              <p className="text-xs text-mute">
                {[c.code, c.category, c.ltp && `L-T-P ${c.ltp}`, c.credits !== null && `${c.credits} ${t('creditsLabel')}`].filter(Boolean).join(' · ')}
              </p>
            </Link>
          ))}
          <p className="pt-1 text-sm text-mute">
            {t('totalCredits')}: {current.credits}
          </p>
          {!current.verified && <p className="text-sm text-red-400">{t('unverifiedNote')}</p>}
        </div>
      )}

      {current && (
        <div className="grid gap-2 sm:grid-cols-2">
          {(['qp', 'lab'] as const).map((k) => (
            <Link
              key={k}
              to={`/folder/anna/${p.id}/${k}/${current.sem}`}
              className="btn block rounded-xl border border-line bg-glass2 px-4 py-3 font-semibold text-ink backdrop-blur-md"
            >
              {t(k === 'qp' ? 'qpTitle' : 'labTitle')}
            </Link>
          ))}
        </div>
      )}

      <div className="space-y-1">
        <a href={p.pdf} target="_blank" rel="noopener noreferrer" className="btn inline-block rounded-2xl border border-line bg-glass2 px-5 py-3 text-sm font-semibold text-ink">
          {t('officialPdf')} ↗
        </a>
        <p className="text-xs text-mute">{t('officialPdfNote')}</p>
      </div>
    </div>
  )
}