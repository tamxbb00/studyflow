import { Link, Navigate, useParams } from 'react-router-dom'
import Reveal from '../components/Reveal'
import NotesFolder from '../components/NotesFolder'
import { useLang } from '../i18n/langContext'
import { SCHOOL_IDS, findSubject } from '../data/tn'

/* One subject: its notes folder, plus placeholders for Learn, Ask AI and Practice (built in later steps). */
export default function SubjectPage() {
  const { t, lang } = useLang()
  const { cls = '', subject = '' } = useParams()
  const info = findSubject(subject)
  if (!info || !SCHOOL_IDS.includes(cls)) return <Navigate to="/dashboard" replace />
  const other = lang === 'en' ? 'ta' : 'en'

  return (
    <div className="mx-auto max-w-2xl space-y-5 pt-4">
      <Link to={`/section/${cls}`} className="text-sm text-mute hover:text-ink">
        ← {t('backToSubjectList')}
      </Link>
      <Reveal type="fade-down">
        <h1 className="text-3xl font-bold">{info[lang]}</h1>
        <p className="text-mute">{info[other]}</p>
      </Reveal>

      <NotesFolder key={`${cls}/${subject}`} section={cls} subject={subject} />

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