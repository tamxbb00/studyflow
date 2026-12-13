import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useLang } from '../i18n/langContext'
import { useFolders } from '../lib/useFolders'
import SmartUpload from './SmartUpload'

const field = 'w-full rounded-xl border border-line bg-glass2 px-4 py-3 text-ink outline-none focus:border-ink'

/* The student's own folders, such as "Quantum Physics". Upload a file and StudyFlow suggests the folder, and learns from each answer.
   Works for every class and programme, next to the ready-made subjects. */
export default function MyFolders() {
  const { t } = useLang()
  const { folders: all, error, create, setKeywords } = useFolders()
  const folders = all ? all.filter((f) => !f.scope) : null /* semester folders live on their semester page */
  const [name, setName] = useState('')
  const [keywords, setWords] = useState('')
  const [message, setMessage] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function add() {
    const clean = name.trim()
    if (!clean) return
    if (folders?.some((f) => f.name.toLowerCase() === clean.toLowerCase())) {
      setMessage(t('folderExists'))
      return
    }
    setBusy(true)
    setMessage(null)
    const problem = await create(clean, keywords)
    setBusy(false)
    if (problem) setMessage(t('uploadFailed', { message: problem }))
    else {
      setName('')
      setWords('')
    }
  }

  return (
    <section className="space-y-4 border-t border-line pt-5" aria-label={t('yourFolders')}>
      <div>
        <h2 className="text-xl font-bold">{t('yourFolders')}</h2>
        <p className="mt-1 text-sm text-mute">{t('mySubjectsHint')}</p>
      </div>

      {error && <p className="text-sm text-red-400">{t('foldersLoadFailed', { message: error })}</p>}
      {!folders && !error && <p className="text-sm text-mute">{t('loading')}</p>}

      {folders && (
        <>
          <SmartUpload folders={folders} onLearn={setKeywords} />
          <Link to="/scan" className="btn block rounded-2xl border border-line bg-glass p-4 font-semibold text-ink backdrop-blur-md">{t('scanOpen')} →</Link>

          {folders.length === 0 ? (
            <p className="text-sm text-mute">{t('noFolders')}</p>
          ) : (
            <div className="grid gap-2">
              {folders.map((f) => (
                <Link key={f.id} to={`/subjects/${f.id}`} className="btn rounded-xl border border-line bg-glass px-4 py-3 font-semibold text-ink backdrop-blur-md">
                  {f.name}
                </Link>
              ))}
            </div>
          )}

          <div className="space-y-3 rounded-2xl border border-line bg-glass p-5 backdrop-blur-md">
            <h3 className="text-lg font-bold">{t('addFolder')}</h3>
            <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} placeholder={t('folderName')} aria-label={t('folderName')} className={field} />
            <textarea value={keywords} onChange={(e) => setWords(e.target.value)} maxLength={5000} rows={3} placeholder={t('folderKeywords')} aria-label={t('folderKeywords')} className={field} />
            <p className="text-xs text-mute">{t('folderKeywordsHint')}</p>
            {message && <p className="text-sm text-red-400">{message}</p>}
            <button type="button" disabled={busy || !name.trim()} onClick={() => void add()} className="btn rounded-2xl border border-line bg-glass2 px-5 py-3 font-semibold text-ink disabled:opacity-50">
              {t('createFolder')}
            </button>
          </div>
        </>
      )}
    </section>
  )
}