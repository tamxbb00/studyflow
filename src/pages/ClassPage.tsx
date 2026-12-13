import { useState } from 'react'
import { Link } from 'react-router-dom'
import Reveal from '../components/Reveal'
import { useLang } from '../i18n/langContext'
import { useProfile } from '../lib/useProfile'
import { GROUPS, SUBJECTS_10, TEXTBOOKS_URL, type Subject } from '../data/tn'
import type { Key } from '../i18n/translations'
import { useNoteCounts } from '../lib/useNoteCounts'
import QuickLinks from '../components/QuickLinks'

const TITLES: Record<string, Key> = { '10': 'card10', '11': 'card11', '12': 'card12' }

/* The subject list of 10th, 11th or 12th. 11th and 12th show the subjects of the student's group. */
export default function ClassPage({ classId }: { classId: string }) {
  const { t, lang } = useLang()
  const { profile } = useProfile()
  const mine = String(profile?.answers?.group ?? '')
  const [picked, setPicked] = useState<string | null>(null)
  const groupId = picked ?? (GROUPS.some((g) => g.id === mine) ? mine : GROUPS[0].id)

  const isHigher = classId !== '10'
  const subjects: Subject[] = isHigher ? (GROUPS.find((g) => g.id === groupId)?.subjects ?? []) : SUBJECTS_10
  const other = lang === 'en' ? 'ta' : 'en'
  const counts = useNoteCounts(classId)

  return (
    <div className="mx-auto max-w-2xl space-y-5 pt-4">
      <Reveal type="fade-down">
        <h1 className="text-3xl font-bold">{t(TITLES[classId])}</h1>
        <p className="mt-1 text-mute">{t('chooseSubject')}</p>
      </Reveal>

      {isHigher && (
        <div role="group" aria-label={t('yourGroup')} className="flex flex-wrap gap-2">
          {GROUPS.map((g) => (
            <button
              key={g.id}
              type="button"
              aria-pressed={g.id === groupId}
              onClick={() => setPicked(g.id)}
              className={`btn rounded-full border px-4 py-2 text-sm font-semibold text-ink ${
                g.id === groupId ? 'border-ink bg-glass2' : 'border-line bg-glass'
              }`}
            >
              {g[lang]}
            </button>
          ))}
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        {subjects.map((s, i) => (
          <Reveal key={s.id} type="fade-up" delay={i * 60}>
            <Link to={`/subject/${classId}/${s.id}`} className="btn block rounded-2xl border border-line bg-glass p-5 text-ink backdrop-blur-md">
              <p className="text-lg font-bold">{s[lang]}</p>
              <p className="text-sm text-mute">{s[other]}</p>
              {counts && (
                <p className="mt-2 text-xs font-semibold text-mute">
                  📁 {(counts.get(s.id) ?? 0) === 0 ? (lang === 'ta' ? 'காலி' : 'Empty') : lang === 'ta' ? `${counts.get(s.id)} கோப்பு` : `${counts.get(s.id)} file(s)`}
                </p>
              )}
            </Link>
          </Reveal>
        ))}
      </div>

      <QuickLinks computer={subjects.some((s) => s.id === 'cs')} />

      <a href={TEXTBOOKS_URL} target="_blank" rel="noopener noreferrer" className="btn inline-block rounded-2xl border border-line bg-glass2 px-5 py-3 text-sm font-semibold text-ink">
        {t('officialTextbooks')} ↗
      </a>
    </div>
  )
}