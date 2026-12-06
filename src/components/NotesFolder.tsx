import { useRef, useState } from 'react'
import { useLang } from '../i18n/langContext'
import { useNotes, type Note } from '../lib/useNotes'

function size(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

const smallButton = 'btn rounded-xl border border-line bg-glass2 px-3 py-1.5 text-sm font-semibold text-ink'

/* The "My notes" folder of one subject: upload, open and delete files. */
export default function NotesFolder({ section, subject }: { section: string; subject: string }) {
  const { t } = useLang()
  const { notes, loading, error, upload, remove, open } = useNotes(section, subject)
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  function explain(problem: string): string {
    if (problem === 'type') return t('fileType')
    if (problem === 'size') return t('fileTooBig')
    return t('uploadFailed', { message: problem })
  }

  async function handleFiles(files: FileList | null) {
    if (!files || files.length === 0) return
    setBusy(true)
    setMessage(null)
    for (const file of Array.from(files)) {
      const problem = await upload(file)
      if (problem) {
        setMessage(`${file.name}: ${explain(problem)}`)
        break
      }
    }
    setBusy(false)
    if (input.current) input.current.value = ''
  }

  async function handleOpen(note: Note) {
    const problem = await open(note)
    if (problem) setMessage(t('uploadFailed', { message: problem }))
  }

  async function handleDelete(note: Note) {
    if (!window.confirm(`${t('confirmDelete')}\n${note.file_name}`)) return
    const problem = await remove(note)
    if (problem) setMessage(t('uploadFailed', { message: problem }))
  }

  return (
    <section className="space-y-3 rounded-2xl border border-line bg-glass p-5 backdrop-blur-md">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-bold">{t('myNotes')}</h2>
        <button type="button" disabled={busy} onClick={() => input.current?.click()} className={`${smallButton} disabled:opacity-50`}>
          {busy ? t('uploading') : t('uploadNotes')}
        </button>
        <input
          ref={input}
          type="file"
          multiple
          accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx,.ppt,.pptx,.txt"
          className="hidden"
          onChange={(e) => void handleFiles(e.target.files)}
        />
      </div>
      <p className="text-xs text-mute">{t('notesHint')}</p>

      {message && <p className="text-sm text-red-400">{message}</p>}
      {error && <p className="text-sm text-red-400">{t('notesLoadFailed', { message: error })}</p>}
      {loading && !error && <p className="text-sm text-mute">{t('loading')}</p>}
      {!loading && !error && notes.length === 0 && <p className="text-sm text-mute">{t('notesEmpty')}</p>}

      <ul className="space-y-2">
        {notes.map((n) => (
          <li key={n.id} className="flex items-center justify-between gap-3 rounded-xl border border-line bg-glass2 px-3 py-2">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{n.file_name}</p>
              <p className="text-xs text-mute">
                {size(n.file_size)} · {new Date(n.created_at).toLocaleDateString()}
              </p>
            </div>
            <div className="flex shrink-0 gap-2">
              <button type="button" className={smallButton} onClick={() => void handleOpen(n)}>
                {t('openFile')}
              </button>
              <button type="button" className={smallButton} onClick={() => void handleDelete(n)}>
                {t('deleteFile')}
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}