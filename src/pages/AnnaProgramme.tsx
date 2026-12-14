import { useState } from 'react'
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom'
import Reveal from '../components/Reveal'
import { useLang } from '../i18n/langContext'
import { courseKey, useAnna } from '../lib/useAnna'
import FolderCard from '../components/FolderCard'
import { isMinorAnna } from '../lib/major'
import { useNoteCounts } from '../lib/useNoteCounts'
import SmartUpload from '../components/SmartUpload'
import SemesterFolders from '../components/SemesterFolders'
import { useFolders } from '../lib/useFolders'
import { semesterTargets } from '../lib/semesterTargets'
import QuickLinks from '../components/QuickLinks'
import { isComputerProgramme } from '../lib/computerSubjects'

/* One programme: choose a semester and see its courses. */
export default function AnnaProgramme() {
  const { t, lang } = useLang()
  const { prog = '' } = useParams()
  const [params, setParams] = useSearchParams()
  const data = useAnna()
  const [reload, setReload] = useState(0)
  const counts = useNoteCounts('anna-r2025', reload)
  const mineCounts = useNoteCounts('mine', reload)
  const mine = useFolders()

  if (!data) return <p className="pt-6 text-center text-mute">{t('loading')}</p>
  const p = data.find((x) => x.id === prog)
  if (!p) return <Navigate to="/anna/r2025" replace />

  const wanted = Number(params.get('sem'))
  const current = p.semesters.find((s) => s.sem === wanted) ?? p.semesters[0]

  /* Folders the student added inside this semester are stored with a scope, so they do not show up on other semesters or on My Subjects. */
  const scope = current ? `anna-r2025:${p.id}:${current.sem}` : ''
  const semFolders = (mine.folders ?? []).filter((f) => f.scope === scope)

  return (
    <div className="mx-auto max-w-2xl space-y-5 pt-4">
      <Link to="/anna/r2025" className="backlink text-sm text-mute hover:text-ink">← {t('backToDepartments')}</Link>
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
        <SmartUpload
          key={`${p.id}-${current.sem}`}
          section="anna-r2025"
          folders={semesterTargets(
            current.courses.filter((c) => !isMinorAnna(c)).map((c) => ({ id: `${p.id}~${courseKey(current.sem, c)}`, title: c.title, code: c.code })),
            [
              { id: `${p.id}~qp-${current.sem}`, name: t('qpTitle'), section: 'anna' },
              { id: `${p.id}~lab-${current.sem}`, name: t('labTitle'), section: 'anna' },
              ...semFolders.map((f) => ({ id: f.id, name: f.name, section: 'mine' })),
            ],
          )}
          onSaved={() => setReload((n) => n + 1)}
          title={`${t('smartUploadTitle')} · ${t('semesterLabel')} ${current.sem}`}
          hint={lang === 'ta' ? 'கோப்புகளைத் தேர்ந்தெடுங்கள். பெயரையும் உள்ளே உள்ள உரையையும் படித்து, இந்தப் பருவத்தின் சரியான பாடக் கோப்புறையை StudyFlow பரிந்துரைக்கும். முடிவு உங்களுடையது.' : 'Choose files. StudyFlow reads the name and the text inside and suggests the right subject folder of this semester. You decide.'}
        />
      )}

      {current && (
        <div className="space-y-2">
          {current.courses.filter((c) => !isMinorAnna(c)).map((c) => (
            <FolderCard
              key={courseKey(current.sem, c)}
              to={`/anna/r2025/${p.id}/${courseKey(current.sem, c)}`}
              title={c.title}
              detail={[c.code, c.category, c.credits !== null && `${c.credits} ${t('creditsLabel')}`].filter(Boolean).join(' · ')}
              count={counts ? (counts.get(`${p.id}~${courseKey(current.sem, c)}`) ?? 0) : null}
            />
          ))}
          {current.courses.some(isMinorAnna) && (
            <details className="rounded-xl border border-line bg-glass p-3 backdrop-blur-md">
              <summary className="cursor-pointer text-sm font-semibold text-mute">
                {lang === 'ta' ? 'மற்ற பாடங்கள்' : 'Other courses'} ({current.courses.filter(isMinorAnna).length})
              </summary>
              <div className="mt-2 space-y-2">
                {current.courses.filter(isMinorAnna).map((c) => (
                  <FolderCard
                    key={courseKey(current.sem, c)}
                    to={`/anna/r2025/${p.id}/${courseKey(current.sem, c)}`}
                    title={c.title}
                    detail={[c.code, c.credits !== null && `${c.credits} ${t('creditsLabel')}`].filter(Boolean).join(' · ')}
                    count={counts ? (counts.get(`${p.id}~${courseKey(current.sem, c)}`) ?? 0) : null}
                  />
                ))}
              </div>
            </details>
          )}
          <p className="pt-1 text-sm text-mute">
            {t('totalCredits')}: {current.credits}
          </p>
          {!current.verified && <p className="text-sm text-red-400">{t('unverifiedNote')}</p>}
        </div>
      )}

      {current && (
        <SemesterFolders
          key={scope}
          folders={semFolders}
          counts={mineCounts}
          reserved={[...current.courses.map((c) => c.title), t('qpTitle'), t('labTitle')]}
          onCreate={(name, keywords) => mine.create(name, keywords, scope)}
        />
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

      <QuickLinks computer={isComputerProgramme(p.name)} />

      <div className="space-y-1">
        <a href={p.pdf} target="_blank" rel="noopener noreferrer" className="btn inline-block rounded-2xl border border-line bg-glass2 px-5 py-3 text-sm font-semibold text-ink">
          {t('officialPdf')} ↗
        </a>
        <p className="text-xs text-mute">{t('officialPdfNote')}</p>
      </div>
    </div>
  )
}