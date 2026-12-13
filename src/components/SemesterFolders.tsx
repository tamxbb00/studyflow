import { useState } from 'react'
import { useLang } from '../i18n/langContext'
import FolderCard from './FolderCard'
import type { Folder } from '../lib/useFolders'

const field = 'w-full rounded-xl border border-line bg-glass2 px-4 py-3 text-ink outline-none focus:border-ink'

/* The student's own folders inside one semester, and the "Add a folder" form.
   `reserved` holds the names already used on this semester page, so a new folder cannot copy one. */
export default function SemesterFolders({
  folders,
  counts,
  reserved,
  onCreate,
}: {
  folders: Folder[]
  counts: Map<string, number> | null
  reserved: string[]
  onCreate: (name: string, keywords: string) => Promise<string | null>
}) {
  const { t } = useLang()
  const [name, setName] = useState('')
  const [keywords, setWords] = useState('')
  const [message, setMessage] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function add() {
    const clean = name.trim()
    if (!clean) return
    const lower = clean.toLowerCase()
    if (folders.some((f) => f.name.toLowerCase() === lower) || reserved.some((r) => r.trim().toLowerCase() === lower)) {
      setMessage(t('folderExists'))
      return
    }
    setBusy(true)
    setMessage(null)
    const problem = await onCreate(clean, keywords)
    setBusy(false)
    if (problem) setMessage(t('uploadFailed', { message: problem }))
    else {
      setName('')
      setWords('')
    }
  }

  return (
    <div className="space-y-2">
      {folders.length > 0 && (
        <div className="space-y-2">
          <h2 className="pt-1 text-sm font-semibold text-mute">{t('yourFolders')}</h2>
          {folders.map((f) => (
            <FolderCard key={f.id} to={`/subjects/${f.id}`} title={f.name} count={counts ? (counts.get(f.id) ?? 0) : null} />
          ))}
        </div>
      )}

      <div className="space-y-3 rounded-2xl border border-line bg-glass p-5 backdrop-blur-md">
        <h3 className="text-lg font-bold">{t('addFolder')}</h3>
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={60} placeholder={t('folderName')} aria-label={t('folderName')} className={field} />
        <textarea value={keywords} onChange={(e) => setWords(e.target.value)} maxLength={5000} rows={2} placeholder={t('folderKeywords')} aria-label={t('folderKeywords')} className={field} />
        {message && <p className="text-sm text-red-400">{message}</p>}
        <button type="button" disabled={busy || !name.trim()} onClick={() => void add()} className="btn rounded-2xl border border-line bg-glass2 px-5 py-3 font-semibold text-ink disabled:opacity-50">
          {t('createFolder')}
        </button>
      </div>
    </div>
  )
}