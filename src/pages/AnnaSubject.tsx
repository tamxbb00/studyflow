import { Link, Navigate, useParams } from 'react-router-dom'
import Reveal from '../components/Reveal'
import NotesFolder from '../components/NotesFolder'
import { useLang } from '../i18n/langContext'
import { courseKey, useAnna } from '../lib/useAnna'

/* One Anna University subject: details, a notes folder, and placeholders for Learn, Ask AI and Practice. */
export default function AnnaSubject() {
  const { t } = useLang()
  const { prog = '', sub = '' } = useParams()
  const data = useAnna()

  if (!data) return <p className="pt-6 text-center text-mute">{t('loading')}</p>
  const p = data.find((x) => x.id === prog)
  const found = p?.semesters.flatMap((s) => s.courses.map((c) => ({ sem: s.sem, c }))).find((x) => courseKey(x.sem, x.c) === sub)
  if (!p || !found) return <Navigate to={p ? `/anna/r2025/${p.id}` : '/anna/r2025'} replace />
  const { sem, c } = found

  return (
    <div className="mx-auto max-w-2xl space-y-5 pt-4">
      <Link to={`/anna/r2025/${p.id}?sem=${sem}`} className="text-sm text-mute hover:text-ink">← {t('backToSemesters')}</Link>
      <Reveal type="fade-down">
        <h1 className="text-2xl font-bold">{c.title}</h1>
        <p className="text-sm text-mute">
          {[c.code, `${t('semesterLabel')} ${sem}`, c.category, c.ltp && `L-T-P ${c.ltp}`, c.credits !== null && `${c.credits} ${t('creditsLabel')}`].filter(Boolean).join(' · ')}
        </p>
        <p className="text-xs text-mute">{p.name}</p>
      </Reveal>

      <NotesFolder key={`${p.id}~${sub}`} section="anna-r2025" subject={`${p.id}~${sub}`} />

      <div className="grid gap-3 sm:grid-cols-3">
        {(['learnSoon', 'askAiSoon', 'practiceSoon'] as const).map((k) => (
          <div key={k} className="rounded-2xl border border-line bg-glass p-4 backdrop-blur-md">
            <p className="font-semibold">{t(k)}</p>
            <p className="text-xs text-mute">{t('comingSoonTitle')}</p>
          </div>
        ))}
      </div>
    </div>
  )
}