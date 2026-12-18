import { Link, Navigate, useParams } from 'react-router-dom'
import Reveal from '../components/Reveal'
import NotesFolder from '../components/NotesFolder'
import LearnPanel from '../components/LearnPanel'
import PracticeLinks from '../components/PracticeLinks'
import McqCard from '../components/McqCard'
import ImportantCard from '../components/ImportantCard'
import QuickLinks from '../components/QuickLinks'
import { isComputerProgramme, isComputerRelated } from '../lib/computerSubjects'
import { useLang } from '../i18n/langContext'
import { bduKey, useBdu } from '../lib/useBdu'

/* One Bharathidasan course: details, marks, a notes folder, and placeholders for Learn, Ask AI and Practice. */
export default function BduSubject() {
  const { t } = useLang()
  const { prog = '', sub = '' } = useParams()
  const data = useBdu()

  if (!data) return <p className="pt-6 text-center text-mute">{t('loading')}</p>
  const p = [...data.programmes, ...data.common].find((x) => x.id === prog)
  const found = p?.semesters.flatMap((s) => s.courses.map((c, i) => ({ sem: s.sem, c, key: bduKey(s.sem, i) }))).find((x) => x.key === sub)
  if (!p || !found) return <Navigate to={p ? `/bdu/${p.id}` : '/bdu'} replace />
  const { sem, c } = found
  const marks = [c.i !== undefined && `${t('internalLabel')} ${c.i}`, c.e !== undefined && `${t('externalLabel')} ${c.e}`, c.m !== undefined && `${t('marksLabel')} ${c.m}`].filter(Boolean)

  return (
    <div className="mx-auto max-w-2xl space-y-5 pt-4">
      <Link to={`/bdu/${p.id}?sem=${sem}`} className="backlink text-sm text-mute hover:text-ink">← {t('backToSemesters')}</Link>
      <Reveal type="fade-down">
        <h1 className="text-2xl font-bold">{c.t}</h1>
        <p className="text-sm text-mute">
          {[c.g, `${t('semesterLabel')} ${sem}`, c.cr !== undefined && `${c.cr} ${t('creditsLabel')}`, c.h !== undefined && `${c.h} ${t('hoursLabel')}`, c.x !== undefined && `${c.x} ${t('examHoursLabel')}`].filter(Boolean).join(' · ')}
        </p>
        {marks.length > 0 && <p className="text-xs text-mute">{marks.join(' · ')}</p>}
        <p className="text-xs text-mute">{c.c} · {p.name}</p>
      </Reveal>

      <NotesFolder key={`${p.id}~${sub}`} section="bdu" subject={`${p.id}~${sub}`} />

      <QuickLinks computer={isComputerRelated(c.t) || isComputerProgramme(p.name)} />

      <LearnPanel subject={c.t} />
      <McqCard subject={c.t} subjectKey={`bdu:${sub}`} />
      <ImportantCard subject={c.t} subjectKey={`bdu:${sub}`} />
      <PracticeLinks kind="bdu" />
    </div>
  )
}