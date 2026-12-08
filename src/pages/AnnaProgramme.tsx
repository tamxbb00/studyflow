import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom'
import Reveal from '../components/Reveal'
import { SetMineButton } from '../components/MyProgramme'
import { useLang } from '../i18n/langContext'
import { courseKey, useAnna } from '../lib/useAnna'

/* One programme: choose a semester and see its courses. */
export default function AnnaProgramme() {
  const { t, lang } = useLang()
  const tx = (en: string, ta: string) => (lang === 'ta' ? ta : en)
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
        {p.total !== null && <p className="text-sm text-mute">{t('totalCredits')} ({tx('whole programme', 'முழுப் படிப்பு')}): {p.total}</p>}
      </Reveal>
      <SetMineButton storeKey="annaProgramme" id={p.id} />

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

      {p.extras.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-mute">{tx('Other courses in this curriculum', 'இந்தப் பாடத்திட்டத்தின் மற்ற பாடங்கள்')}</h2>
          {p.extras.map((c) => (
            <Link key={c.code} to={`/anna/r2025/${p.id}/${c.code}`} className="btn block rounded-xl border border-line bg-glass px-4 py-3 text-ink backdrop-blur-md">
              <p className="font-semibold">{c.title}</p>
              <p className="text-xs text-mute">{[c.code, c.credits !== null && `${c.credits} ${t('creditsLabel')}`].filter(Boolean).join(' · ')}</p>
            </Link>
          ))}
        </section>
      )}

      {p.semesters.length > 0 && <p className="text-xs text-mute">{tx('Programme elective choices are listed as streams in the official PDF.', 'விருப்பப் பாடத் தேர்வுகள் அதிகாரப்பூர்வ PDF-இல் துறைகளாகக் கொடுக்கப்பட்டுள்ளன.')}</p>}

      <div className="space-y-1">
        <a href={p.pdf} target="_blank" rel="noopener noreferrer" className="btn inline-block rounded-2xl border border-line bg-glass2 px-5 py-3 text-sm font-semibold text-ink">
          {t('officialPdf')} ↗
        </a>
        <p className="text-xs text-mute">{t('officialPdfNote')}</p>
      </div>
    </div>
  )
}