import { useEffect, useRef, useState } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { useLang } from '../i18n/langContext'
import { STUDENT_QUOTA, useNotes, type Note } from '../lib/useNotes'
import { useScanText } from '../lib/scanText'
import AiHelper from './AiHelper'
import NoteReader from './NoteReader'
import { useAuth } from '../lib/authContext'
import { offlineIds, removeOffline, saveOffline } from '../lib/offline'
import PasteButton from './PasteButton'

function size(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

const smallButton = 'btn rounded-xl border border-line bg-glass2 px-3 py-1.5 text-sm font-semibold text-ink'

/* The "My notes" folder of one subject: upload, open and delete files. */
export default function NotesFolder({
  section,
  subject,
  moveTargets,
}: {
  section: string
  subject: string
  moveTargets?: { id: string; name: string }[]
}) {
  const { t, lang } = useLang()
  const tx = (en: string, ta: string) => (lang === 'ta' ? ta : en)
  const { user } = useAuth()
  const [kept, setKept] = useState<string[]>([])
  const [keeping, setKeeping] = useState<string | null>(null)
  const s = useScanText()
  const here = useLocation().pathname
  const { notes, used, loading, error, upload, rename, move, remove, open } = useNotes(section, subject)
  const input = useRef<HTMLInputElement>(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const [helpNote, setHelpNote] = useState<Note | null>(null)
  const [readNote, setReadNote] = useState<Note | null>(null)

  useEffect(() => {
    void offlineIds().then(setKept)
  }, [])

  async function handleOffline(note: Note) {
    if (!user) return
    setKeeping(note.id)
    setMessage(null)
    if (kept.includes(note.id)) await removeOffline(note.id)
    else {
      const problem = await saveOffline(user.id, note)
      if (problem === 'network') setMessage(tx('Could not download the file. Check your internet.', 'கோப்பைப் பதிவிறக்க முடியவில்லை. இணையத்தைச் சரிபார்க்கவும்.'))
      if (problem === 'space') setMessage(tx('This device has no room to keep the file.', 'இந்தச் சாதனத்தில் கோப்பைச் சேமிக்க இடமில்லை.'))
    }
    setKept(await offlineIds())
    setKeeping(null)
  }

  function explain(problem: string): string {
    if (problem === 'type') return t('fileType')
    if (problem === 'size') return t('fileTooBig')
    if (problem === 'quota') return t('quotaFull')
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

  async function handleRename(note: Note) {
    const name = window.prompt(t('renamePrompt'), note.file_name)
    if (name === null) return
    const problem = await rename(note, name)
    if (problem) setMessage(t('uploadFailed', { message: problem }))
  }

  async function handleMove(note: Note, to: string) {
    if (!to) return
    const problem = await move(note, to)
    if (problem) setMessage(t('uploadFailed', { message: problem }))
  }

  async function handleDelete(note: Note) {
    if (!window.confirm(`${t('confirmDelete')}\n${note.file_name}`)) return
    const problem = await remove(note)
    if (problem) setMessage(t('uploadFailed', { message: problem }))
    else await removeOffline(note.id)
  }

  return (
    <section className="space-y-3 rounded-2xl border border-line bg-glass p-5 backdrop-blur-md">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <h2 className="text-lg font-bold">{t('myNotes')}</h2>
        <div className="flex flex-wrap justify-end gap-2">
          <Link to={`/scan?section=${encodeURIComponent(section)}&subject=${encodeURIComponent(subject)}&back=${encodeURIComponent(here)}`} className={smallButton}>
            {s('scanPagesBtn')}
          </Link>
          <button type="button" disabled={busy} onClick={() => input.current?.click()} className={`${smallButton} disabled:opacity-50`}>
            {busy ? t('uploading') : t('uploadNotes')}
          </button>
          <PasteButton accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx,.ppt,.pptx,.txt" disabled={busy} className={`${smallButton} disabled:opacity-50`} onFiles={(f) => void handleFiles(f)} />
        </div>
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
      <p className="text-xs text-mute">{t('compressHint')}</p>
      <div className="space-y-1">
        <div className="h-1.5 overflow-hidden rounded-full bg-glass2" role="progressbar" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.min(100, Math.round((used / STUDENT_QUOTA) * 100))} aria-label={t('storageUsed')}>
          <div className="h-full rounded-full bg-ink" style={{ width: `${Math.min(100, (used / STUDENT_QUOTA) * 100)}%` }} />
        </div>
        <p className="text-xs text-mute">{t('storageUsed')}: {size(used)} / {size(STUDENT_QUOTA)}</p>
      </div>

      {message && <p className="text-sm text-red-400">{message}</p>}
      {error && <p className="text-sm text-red-400">{t('notesLoadFailed', { message: error })}</p>}
      {loading && !error && <p className="text-sm text-mute">{t('loading')}</p>}
      {!loading && !error && notes.length === 0 && <p className="text-sm text-mute">{t('notesEmpty')}</p>}

      <ul className="space-y-2">
        {notes.map((n) => (
          <li key={n.id} className="space-y-2 rounded-xl border border-line bg-glass2 px-3 py-2">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{n.file_name}</p>
              <p className="text-xs text-mute">
                {size(n.file_size)} · {new Date(n.created_at).toLocaleDateString()}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <button type="button" className={smallButton} onClick={() => setReadNote(n)}>
                {t('readNote')}
              </button>
              <button type="button" className={smallButton} onClick={() => setHelpNote(n)}>
                {t('aiHelp')}
              </button>
              <button type="button" className={smallButton} onClick={() => void handleRename(n)}>
                {t('renameFile')}
              </button>
              {moveTargets && moveTargets.length > 0 && (
                <select
                  value=""
                  onChange={(e) => void handleMove(n, e.target.value)}
                  aria-label={t('moveTo')}
                  className="rounded-xl border border-line bg-glass2 px-2 py-1.5 text-sm font-semibold text-ink"
                >
                  <option value="">{t('moveTo')}</option>
                  {moveTargets.map((m) => (
                    <option key={m.id} value={m.id}>{m.name}</option>
                  ))}
                </select>
              )}
              <button type="button" className={smallButton} onClick={() => void handleOpen(n)}>
                {t('openFile')}
              </button>
              <button type="button" className={smallButton} disabled={keeping !== null} aria-pressed={kept.includes(n.id)} onClick={() => void handleOffline(n)}>
                {keeping === n.id ? '…' : kept.includes(n.id) ? tx('✓ Offline', '✓ ஆஃப்லைன்') : tx('Save offline', 'ஆஃப்லைனில் சேமி')}
              </button>
              <button type="button" className={smallButton} onClick={() => void handleDelete(n)}>
                {t('deleteFile')}
              </button>
            </div>
          </li>
        ))}
      </ul>
      {helpNote && <AiHelper note={helpNote} onClose={() => setHelpNote(null)} />}
      {readNote && <NoteReader note={readNote} onClose={() => setReadNote(null)} />}
    </section>
  )
}