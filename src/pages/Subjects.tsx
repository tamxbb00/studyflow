import { useState } from 'react'
import { Link } from 'react-router-dom'
import MyFolders from '../components/MyFolders'
import Reveal from '../components/Reveal'
import { useLang } from '../i18n/langContext'
import { useMine } from '../lib/useMine'
import { useAnna, courseKey } from '../lib/useAnna'
import { bduKey, useBdu } from '../lib/useBdu'
import { GROUPS, SUBJECTS_10 } from '../data/tn'

const row = 'btn block rounded-xl border border-line bg-glass px-4 py-3 text-ink backdrop-blur-md'
const chip = (on: boolean) => `btn rounded-full border px-4 py-2 text-sm font-semibold text-ink ${on ? 'border-ink bg-glass2' : 'border-line bg-glass'}`

/* The semester to open first: year 1 -> semester 1, year 2 -> semester 3, and so on. */
function firstSem(sems: number[], year: string | null): number | undefined {
  const want = year && /^\d$/.test(year) ? (Number(year) - 1) * 2 + 1 : sems[0]
  return sems.find((s) => s >= want) ?? sems[0]
}

function MySchool({ level, group }: { level: string; group: string | null }) {
  const { lang, t } = useLang()
  const list = level === '10' ? SUBJECTS_10 : (GROUPS.find((g) => g.id === group) ?? GROUPS[0]).subjects
  return (
    <div className="space-y-2">
      {list.map((s) => (
        <Link key={s.id} to={`/subject/${level}/${s.id}`} className={row}>
          <p className="font-semibold">{s[lang]}</p>
          <p className="text-xs text-mute">{s[lang === 'en' ? 'ta' : 'en']}</p>
        </Link>
      ))}
      <Link to={`/section/${level}`} className="inline-block pt-1 text-sm text-mute underline">{t('chooseSubject')}</Link>
    </div>
  )
}

function MyAnna({ mine, year }: { mine: string | null; year: string | null }) {
  const { t, lang } = useLang()
  const data = useAnna()
  const [picked, setPicked] = useState<number | null>(null)
  const tx = (en: string, ta: string) => (lang === 'ta' ? ta : en)
  if (!data) return <p className="text-mute">{t('loading')}</p>
  const p = data.find((x) => x.id === mine)
  if (!p) {
    return <p className="text-sm text-mute">{tx('Open Anna University on the dashboard and choose your programme. It will appear here.', 'டாஷ்போர்டில் அண்ணா பல்கலைக்கழகத்தைத் திறந்து உங்கள் படிப்பைத் தேர்ந்தெடுங்கள். அது இங்கே தெரியும்.')}</p>
  }
  const sems = p.semesters.map((s) => s.sem)
  const sem = picked ?? firstSem(sems, year)
  const current = p.semesters.find((s) => s.sem === sem)
  return (
    <div className="space-y-3">
      <Link to={`/anna/r2025/${p.id}`} className="block text-sm underline">{p.name}</Link>
      <div role="group" aria-label={t('semesterLabel')} className="flex flex-wrap gap-2">
        {sems.map((n) => (
          <button key={n} type="button" aria-pressed={n === sem} onClick={() => setPicked(n)} className={chip(n === sem)}>
            {t('semesterLabel')} {n}
          </button>
        ))}
      </div>
      {current?.courses.map((c) => (
        <Link key={courseKey(current.sem, c)} to={`/anna/r2025/${p.id}/${courseKey(current.sem, c)}`} className={row}>
          <p className="font-semibold">{c.title}</p>
          <p className="text-xs text-mute">{[c.code, c.category, c.credits !== null && `${c.credits} ${t('creditsLabel')}`].filter(Boolean).join(' · ')}</p>
        </Link>
      ))}
    </div>
  )
}

function MyBdu({ mine, year }: { mine: string | null; year: string | null }) {
  const { t, lang } = useLang()
  const data = useBdu()
  const [picked, setPicked] = useState<number | null>(null)
  const tx = (en: string, ta: string) => (lang === 'ta' ? ta : en)
  if (!data) return <p className="text-mute">{t('loading')}</p>
  const p = data.programmes.find((x) => x.id === mine)
  if (!p) {
    return <p className="text-sm text-mute">{tx('Open Bharathidasan University on the dashboard and choose your programme. It will appear here.', 'டாஷ்போர்டில் பாரதிதாசன் பல்கலைக்கழகத்தைத் திறந்து உங்கள் படிப்பைத் தேர்ந்தெடுங்கள். அது இங்கே தெரியும்.')}</p>
  }
  const sems = p.semesters.map((s) => s.sem)
  const sem = picked ?? firstSem(sems, year)
  const current = p.semesters.find((s) => s.sem === sem)
  return (
    <div className="space-y-3">
      <Link to={`/bdu/${p.id}`} className="block text-sm underline">{p.name}</Link>
      <div role="group" aria-label={t('semesterLabel')} className="flex flex-wrap gap-2">
        {sems.map((n) => (
          <button key={n} type="button" aria-pressed={n === sem} onClick={() => setPicked(n)} className={chip(n === sem)}>
            {t('semesterLabel')} {n}
          </button>
        ))}
      </div>
      {current?.courses.map((c, i) => (
        <Link key={bduKey(current.sem, i)} to={`/bdu/${p.id}/${bduKey(current.sem, i)}`} className={row}>
          <p className="font-semibold">{c.t}</p>
          <p className="text-xs text-mute">{[c.g ?? c.c, c.cr !== undefined && `${c.cr} ${t('creditsLabel')}`].filter(Boolean).join(' · ')}</p>
        </Link>
      ))}
    </div>
  )
}

/* My Subjects: the subjects of the student's own class or programme, taken from their sign-up answers. */
export default function Subjects() {
  const { t, lang } = useLang()
  const { answers, get, loading, error } = useMine()
  const tx = (en: string, ta: string) => (lang === 'ta' ? ta : en)
  const level = typeof answers.level === 'string' ? answers.level : ''
  const year = typeof answers.year === 'string' ? answers.year : null
  const group = typeof answers.group === 'string' ? answers.group : null

  return (
    <div className="mx-auto max-w-2xl space-y-4 pt-4">
      <Reveal type="fade-down">
        <h1 className="text-3xl font-bold">{t('subjectsTitle')}</h1>
      </Reveal>

      {loading && <p className="text-mute">{t('loading')}</p>}
      {error && <p className="text-sm text-red-400">{error}</p>}

      {!loading && ['10', '11', '12'].includes(level) && <MySchool level={level} group={group} />}
      {!loading && level === 'anna' && <MyAnna mine={get('annaProgramme')} year={year} />}
      {!loading && level === 'bdu' && <MyBdu mine={get('bduProgramme')} year={year} />}
      {!loading && !level && (
        <p className="text-sm text-mute">{tx('Finish the sign-up questions to see your subjects here.', 'உங்கள் பாடங்களை இங்கே காண பதிவுக் கேள்விகளை முடிக்கவும்.')}</p>
      )}

      {!loading && <MyFolders />}
    </div>
  )
}