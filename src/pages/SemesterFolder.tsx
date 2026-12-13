import { Link, Navigate, useParams } from 'react-router-dom'
import NotesFolder from '../components/NotesFolder'
import Reveal from '../components/Reveal'
import { useLang } from '../i18n/langContext'

/* Question Papers and Lab Records: one folder of each in every semester of a university programme. */
export default function SemesterFolder() {
  const { t, lang } = useLang()
  const { section = '', prog = '', kind = '', sem = '' } = useParams()
  if ((section !== 'anna' && section !== 'bdu') || (kind !== 'qp' && kind !== 'lab') || !/^\d$/.test(sem)) return <Navigate to="/dashboard" replace />
  const back = section === 'anna' ? `/anna/r2025/${prog}?sem=${sem}` : `/bdu/${prog}?sem=${sem}`
  return (
    <div className="mx-auto max-w-2xl space-y-5 pt-4">
      <Link to={back} className="text-sm text-mute hover:text-ink">← {t('backToSemesters')}</Link>
      <Reveal type="fade-down">
        <h1 className="text-2xl font-bold">{t(kind === 'qp' ? 'qpTitle' : 'labTitle')} · {t('semesterLabel')} {sem}</h1>
        <p className="mt-1 text-sm text-mute">{t(kind === 'qp' ? 'qpHint' : 'labHint')}</p>
      </Reveal>
      {kind === 'lab' && (
        <Link to={`/lab-record/${section}/${prog}/${sem}`} className="btn block rounded-2xl border border-ink bg-glass p-4 text-center font-semibold text-ink">
          ✍ {lang === 'ta' ? 'ஆய்வகப் பதிவு எழுது (PDF)' : 'Write a lab record (PDF)'}
        </Link>
      )}
      <NotesFolder key={`${section}-${prog}-${kind}-${sem}`} section={section} subject={`${prog}~${kind}-${sem}`} />
    </div>
  )
}