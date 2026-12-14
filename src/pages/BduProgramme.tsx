import { useState } from 'react'
import { Link, Navigate, useParams, useSearchParams } from 'react-router-dom'
import Reveal from '../components/Reveal'
import { useLang } from '../i18n/langContext'
import { bduKey, useBdu } from '../lib/useBdu'
import FolderCard from '../components/FolderCard'
import { isMinorBdu } from '../lib/major'
import { useNoteCounts } from '../lib/useNoteCounts'
import SmartUpload from '../components/SmartUpload'
import { semesterTargets } from '../lib/semesterTargets'
import QuickLinks from '../components/QuickLinks'
import { isComputerProgramme } from '../lib/computerSubjects'

/* One Bharathidasan programme: choose a semester and see its courses. */
export default function BduProgramme() {
  const { t, lang } = useLang()
  const { prog = '' } = useParams()
  const [params, setParams] = useSearchParams()
  const data = useBdu()
  const [reload, setReload] = useState(0)
  const counts = useNoteCounts('bdu', reload)

  if (!data) return <p className="pt-6 text-center text-mute">{t('loading')}</p>
  const p = [...data.programmes, ...data.common].find((x) => x.id === prog)
  if (!p) return <Navigate to="/bdu" replace />

  const wanted = Number(params.get('sem'))
  const current = p.semesters.find((s) => s.sem === wanted) ?? p.semesters[0]
  const skillCourse = current?.courses.some((c) => c.g?.startsWith('SEC') && /list|naan/i.test(c.t))
  const idcHere = p.idc.filter((i) => i.sem === current?.sem)

  return (
    <div className="mx-auto max-w-2xl space-y-5 pt-4">
      <Link to="/bdu" className="backlink text-sm text-mute hover:text-ink">← {t('backToProgrammes')}</Link>
      <Reveal type="fade-down">
        <h1 className="text-2xl font-bold">{p.name}</h1>
        <p className="text-sm text-mute">{t('cardBdu')} · {t('bduRegulation')}</p>
      </Reveal>

      {p.partial && <p className="rounded-xl border border-line bg-glass p-3 text-sm text-mute">{t('bduPartialNote')}</p>}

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
          section="bdu"
          folders={semesterTargets(
            current.courses.flatMap((c, i) => (isMinorBdu(c) ? [] : [{ id: `${p.id}~${bduKey(current.sem, i)}`, title: c.t }])),
            [
              { id: `${p.id}~qp-${current.sem}`, name: t('qpTitle'), section: 'bdu' },
              { id: `${p.id}~lab-${current.sem}`, name: t('labTitle'), section: 'bdu' },
            ],
          )}
          onSaved={() => setReload((n) => n + 1)}
          title={`${t('smartUploadTitle')} · ${t('semesterLabel')} ${current.sem}`}
          hint={lang === 'ta' ? 'கோப்புகளைத் தேர்ந்தெடுங்கள். பெயரையும் உள்ளே உள்ள உரையையும் படித்து, இந்தப் பருவத்தின் சரியான பாடக் கோப்புறையை StudyFlow பரிந்துரைக்கும். முடிவு உங்களுடையது.' : 'Choose files. StudyFlow reads the name and the text inside and suggests the right subject folder of this semester. You decide.'}
        />
      )}

      {current && (
        <div className="space-y-2">
          {(() => {
            const all = current.courses.map((c, i) => ({ c, i }))
            const card = ({ c, i }: { c: (typeof current.courses)[number]; i: number }) => (
              <FolderCard
                key={bduKey(current.sem, i)}
                to={`/bdu/${p.id}/${bduKey(current.sem, i)}`}
                title={c.t}
                detail={[c.g ?? c.c, c.cr !== undefined && `${c.cr} ${t('creditsLabel')}`].filter(Boolean).join(' · ')}
                count={counts ? (counts.get(`${p.id}~${bduKey(current.sem, i)}`) ?? 0) : null}
              />
            )
            const minor = all.filter((x) => isMinorBdu(x.c))
            return (
              <>
                {all.filter((x) => !isMinorBdu(x.c)).map(card)}
                {minor.length > 0 && (
                  <details className="rounded-xl border border-line bg-glass p-3 backdrop-blur-md">
                    <summary className="cursor-pointer text-sm font-semibold text-mute">
                      {lang === 'ta' ? 'மற்ற பாடங்கள்' : 'Other courses'} ({minor.length})
                    </summary>
                    <div className="mt-2 space-y-2">{minor.map(card)}</div>
                  </details>
                )}
              </>
            )
          })()}
          {current.cr !== null && (
            <p className="pt-1 text-sm text-mute">
              {t('totalCredits')}: {current.cr}
              {current.hrs !== null && ` · ${t('hoursLabel')}: ${current.hrs}`}
              {current.mk !== null && ` · ${t('marksLabel')}: ${current.mk}`}
            </p>
          )}
          {current.cr !== null && !current.ok && <p className="text-sm text-red-400">{t('unverifiedNote')}</p>}
        </div>
      )}

      {current && (
        <div className="grid gap-2 sm:grid-cols-2">
          {(['qp', 'lab'] as const).map((k) => (
            <Link
              key={k}
              to={`/folder/bdu/${p.id}/${k}/${current.sem}`}
              className="btn block rounded-xl border border-line bg-glass2 px-4 py-3 font-semibold text-ink backdrop-blur-md"
            >
              {t(k === 'qp' ? 'qpTitle' : 'labTitle')}
            </Link>
          ))}
        </div>
      )}

      {skillCourse && p.skill.length > 0 && (
        <div className="space-y-1 rounded-2xl border border-line bg-glass p-4 backdrop-blur-md">
          <p className="font-semibold">{t('bduSkillOptions')}</p>
          <ul className="list-disc space-y-0.5 pl-5 text-sm text-mute">
            {p.skill.map((s) => <li key={s}>{s}</li>)}
          </ul>
        </div>
      )}

      {idcHere.length > 0 && (
        <div className="space-y-1 rounded-2xl border border-line bg-glass p-4 backdrop-blur-md">
          <p className="font-semibold">{t('bduIdcOptions')}</p>
          <ul className="list-disc space-y-0.5 pl-5 text-sm text-mute">
            {idcHere.map((i) => <li key={i.title}>{i.title}</li>)}
          </ul>
        </div>
      )}

      <QuickLinks computer={isComputerProgramme(p.name)} />

      <div className="space-y-1">
        <a href="https://www.bdu.ac.in/" target="_blank" rel="noopener noreferrer" className="btn inline-block rounded-2xl border border-line bg-glass2 px-5 py-3 text-sm font-semibold text-ink">
          {t('bduOfficialSite')} ↗
        </a>
        <p className="text-xs text-mute">{t('bduOfficialNote')}</p>
      </div>
    </div>
  )
}