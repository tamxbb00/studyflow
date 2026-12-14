import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import Reveal from '../components/Reveal'
import SyllabusView from '../components/SyllabusView'
import { useLang } from '../i18n/langContext'
import { useAnna } from '../lib/useAnna'
import { useAnnaSyllabus } from '../lib/useAnnaSyllabus'

/* A course counts as "common" when at least this many programmes have it. */
const MIN_PROGRAMMES = 20

type Row = { code: string; title: string; ltp: string | null; credits: number | null; category: string | null; sem: number; count: number }

/* The first-year courses that most Anna University branches study, each with its official syllabus. */
export default function AnnaCommon() {
  const { t } = useLang()
  const data = useAnna()
  const rows = useMemo<Row[]>(() => {
    if (!data) return []
    const seen = new Map<string, Row & { ids: Set<string> }>()
    for (const p of data) {
      for (const s of p.semesters) {
        for (const c of s.courses) {
          if (!c.code) continue
          const row = seen.get(c.code) ?? { code: c.code, title: c.title, ltp: c.ltp, credits: c.credits, category: c.category, sem: s.sem, count: 0, ids: new Set<string>() }
          row.ids.add(p.id)
          row.count = row.ids.size
          seen.set(c.code, row)
        }
      }
    }
    return [...seen.values()].filter((r) => r.count >= MIN_PROGRAMMES).sort((a, b) => a.sem - b.sem || a.code.localeCompare(b.code))
  }, [data])

  const book = useAnnaSyllabus()

  if (!data) return <p className="pt-6 text-center text-mute">{t('loading')}</p>
  const sems = [...new Set(rows.map((r) => r.sem))]

  return (
    <div className="mx-auto max-w-2xl space-y-5 pt-4">
      <Link to="/anna/r2025" className="backlink text-sm text-mute hover:text-ink">← {t('backToDepartments')}</Link>
      <Reveal type="fade-down">
        <h1 className="text-2xl font-bold">{t('annaCommonTitle')}</h1>
        <p className="text-sm text-mute">{t('annaCommonSub')}</p>
      </Reveal>

      {sems.map((n) => (
        <section key={n} className="space-y-2">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-mute">{t('semesterLabel')} {n}</h2>
          {rows.filter((r) => r.sem === n).map((r) => (
            <details key={r.code} className="rounded-2xl border border-line bg-glass p-4 backdrop-blur-md">
              <summary className="cursor-pointer">
                <span className="font-semibold">{r.title}</span>
                <span className="block text-xs text-mute">
                  {[r.code, r.category, r.ltp && `L-T-P ${r.ltp}`, r.credits !== null && `${r.credits} ${t('creditsLabel')}`, t('annaProgCount', { n: String(r.count) })].filter(Boolean).join(' · ')}
                </span>
              </summary>
              <div className="pt-3">
                {!book && <p className="text-sm text-mute">{t('loading')}</p>}
                {book && book[r.code] && <SyllabusView s={book[r.code]} />}
                {book && !book[r.code] && <p className="text-sm text-mute">{t('sylNone')}</p>}
              </div>
            </details>
          ))}
        </section>
      ))}
    </div>
  )
}