import { Link, Navigate, useParams } from 'react-router-dom'
import Reveal from '../components/Reveal'
import NotesFolder from '../components/NotesFolder'
import LearnPanel from '../components/LearnPanel'
import PracticeLinks from '../components/PracticeLinks'
import McqCard from '../components/McqCard'
import ImportantCard from '../components/ImportantCard'
import AssignmentsCard from '../components/AssignmentsCard'
import QuickLinks from '../components/QuickLinks'
import { isComputerProgramme, isComputerRelated } from '../lib/computerSubjects'
import Syllabus from '../components/Syllabus'
import { useSyllabus } from '../lib/useSyllabus'
import { useLang } from '../i18n/langContext'
import { courseKey, useAnna } from '../lib/useAnna'

/* Topic buttons for the video finder: the bold headings ("Differential Calculus: ...") of the syllabus text. */
function topicsOf(lines: string[] | undefined): string[] {
  const out: string[] = []
  for (const l of lines ?? []) {
    const m = /^([A-Z][^:.]{2,60}):\s/.exec(l)
    if (m && !out.includes(m[1])) out.push(m[1])
  }
  return out.slice(0, 6)
}

/* One Anna University subject: details, a notes folder, and placeholders for Learn, Ask AI and Practice. */
export default function AnnaSubject() {
  const { t, lang } = useLang()
  const { prog = '', sub = '' } = useParams()
  const data = useAnna()
  const wantedCode = (data?.find((x) => x.id === prog)?.semesters.flatMap((s) => s.courses).find((c) => courseKey(0, c) === sub || c.code === sub)?.code) ?? sub
  const syl = useSyllabus(/^[A-Z]{2,3}\d{2}/.test(wantedCode) ? wantedCode : null)

  if (!data) return <p className="pt-6 text-center text-mute">{t('loading')}</p>
  const p = data.find((x) => x.id === prog)
  const inTables = p?.semesters.flatMap((s) => s.courses.map((c) => ({ sem: s.sem, c }))).find((x) => courseKey(x.sem, x.c) === sub)
  const extra = p?.extras.find((e) => e.code === sub)
  const found = inTables ?? (extra ? { sem: 0, c: { code: extra.code, title: extra.title, type: null, ltp: null, credits: extra.credits, category: null } } : undefined)
  if (!p || !found) return <Navigate to={p ? `/anna/r2025/${p.id}` : '/anna/r2025'} replace />
  const { sem, c } = found

  return (
    <div className="mx-auto max-w-2xl space-y-5 pt-4">
      <Link to={sem > 0 ? `/anna/r2025/${p.id}?sem=${sem}` : `/anna/r2025/${p.id}`} className="backlink text-sm text-mute hover:text-ink">← {t('backToSemesters')}</Link>
      <Reveal type="fade-down">
        <h1 className="text-2xl font-bold">{c.title}</h1>
        <p className="text-sm text-mute">
          {[c.code, sem > 0 && `${t('semesterLabel')} ${sem}`, c.category, c.ltp && `L-T-P ${c.ltp}`, c.credits !== null && `${c.credits} ${t('creditsLabel')}`].filter(Boolean).join(' · ')}
        </p>
        <p className="text-xs text-mute">{p.name}</p>
      </Reveal>

      {syl.loading && <p className="text-sm text-mute">{t('loading')}</p>}
      {syl.rec && <Syllabus rec={syl.rec} />}
      {!syl.loading && !syl.rec && (
        <p className="rounded-xl border border-line bg-glass p-3 text-sm text-mute">
          {lang === 'ta' ? 'இந்தப் பாடத்தின் விவரப் பாடத்திட்டம் இன்னும் சேர்க்கப்படவில்லை. அதிகாரப்பூர்வ PDF-ஐப் பார்க்கவும்.' : 'The detailed syllabus for this course is not added yet. See the official PDF.'}
          {' '}<a href={p.pdf} target="_blank" rel="noopener noreferrer" className="underline">{t('officialPdf')} ↗</a>
        </p>
      )}

      <NotesFolder key={`${p.id}~${sub}`} section="anna-r2025" subject={`${p.id}~${sub}`} />

      <QuickLinks computer={isComputerRelated(c.title) || isComputerProgramme(p.name)} />

      <LearnPanel subject={c.title} topics={topicsOf(syl.rec?.b)} />
      <AssignmentsCard key={`${p.id}~${sub}`} subjectKey={`anna:${p.id}~${sub}`} subjectTitle={c.title} />
      <McqCard subject={c.title} subjectKey={`anna:${sub}`} />
      <ImportantCard subject={c.title} subjectKey={`anna:${sub}`} />
      <PracticeLinks kind="anna" />
    </div>
  )
}