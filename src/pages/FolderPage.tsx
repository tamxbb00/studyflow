import { useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import Reveal from '../components/Reveal'
import NotesFolder from '../components/NotesFolder'
import { useLang } from '../i18n/langContext'
import { useFolders, type Folder } from '../lib/useFolders'

/* One of the student's own folders: its notes and the keywords that teach auto-sort. */
export default function FolderPage() {
  const { t } = useLang()
  const { id = '' } = useParams()
  const { folders, error, setKeywords, remove } = useFolders()

  if (error) return <p className="pt-6 text-center text-sm text-red-400">{t('foldersLoadFailed', { message: error })}</p>
  if (!folders) return <p className="pt-6 text-center text-mute">{t('loading')}</p>
  const folder = folders.find((f) => f.id === id)
  if (!folder) return <Navigate to="/subjects" replace />
  return <FolderBody key={folder.id} folder={folder} others={folders.filter((f) => f.id !== folder.id && f.scope === folder.scope)} setKeywords={setKeywords} remove={remove} />
}

function FolderBody({
  folder,
  others,
  setKeywords,
  remove,
}: {
  folder: Folder
  others: Folder[]
  setKeywords: (id: string, keywords: string) => Promise<string | null>
  remove: (id: string) => Promise<string | null>
}) {
  const { t, lang } = useLang()
  const navigate = useNavigate()
  /* A folder added inside a semester goes back to that semester, not to My Subjects. */
  const m = /^anna-r2025:(.+):(\d+)$/.exec(folder.scope)
  const backTo = m ? `/anna/r2025/${m[1]}?sem=${m[2]}` : '/subjects'
  const backText = m ? (lang === 'ta' ? 'பருவத்திற்குத் திரும்பு' : 'Back to semester') : t('backToSubjects')
  const [words, setWords] = useState(folder.keywords)
  const [message, setMessage] = useState<string | null>(null)

  async function save() {
    const problem = await setKeywords(folder.id, words.trim())
    setMessage(problem ? t('uploadFailed', { message: problem }) : t('saved'))
  }

  async function del() {
    if (!window.confirm(`${t('confirmDeleteFolder')}\n${folder.name}`)) return
    const problem = await remove(folder.id)
    if (problem) setMessage(t('uploadFailed', { message: problem }))
    else navigate(backTo, { replace: true })
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5 pt-4">
      <Link to={backTo} className="backlink text-sm text-mute hover:text-ink">← {backText}</Link>
      <Reveal type="fade-down">
        <h1 className="text-2xl font-bold">{folder.name}</h1>
      </Reveal>

      <NotesFolder section="mine" subject={folder.id} moveTargets={others.map((f) => ({ id: f.id, name: f.name }))} />

      <section className="space-y-2 rounded-2xl border border-line bg-glass p-5 backdrop-blur-md">
        <h2 className="text-lg font-bold">{t('folderKeywordsTitle')}</h2>
        <textarea
          value={words}
          onChange={(e) => setWords(e.target.value)}
          maxLength={5000}
          rows={5}
          aria-label={t('folderKeywordsTitle')}
          className="w-full rounded-xl border border-line bg-glass2 px-4 py-3 text-sm text-ink outline-none focus:border-ink"
        />
        <p className="text-xs text-mute">{t('folderKeywordsHint')}</p>
        {message && <p className="text-sm text-mute">{message}</p>}
        <div className="flex gap-2">
          <button type="button" onClick={() => void save()} className="btn rounded-xl border border-line bg-glass2 px-4 py-2 text-sm font-semibold text-ink">
            {t('saveKeywords')}
          </button>
          <button type="button" onClick={() => void del()} className="btn rounded-xl border border-line bg-glass px-4 py-2 text-sm font-semibold text-red-400">
            {t('deleteFolder')}
          </button>
        </div>
      </section>
    </div>
  )
}