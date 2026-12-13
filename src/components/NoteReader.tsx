import { useEffect, useState } from 'react'
import { useLang } from '../i18n/langContext'
import { loadNoteText } from '../lib/noteText'
import ReadAloudButton from './ReadAloudButton'
import type { Note } from '../lib/useNotes'

/* Shows the text inside a note, so the student can select any part and tap Ask AI. */
export default function NoteReader({ note, onClose }: { note: Note; onClose: () => void }) {
  const { t } = useLang()
  const [text, setText] = useState<string | null>(null)

  useEffect(() => {
    let off = false
    void loadNoteText(note).then((x) => {
      if (!off) setText(x)
    })
    return () => {
      off = true
    }
  }, [note])

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 p-3 sm:items-center" role="dialog" aria-modal="true" aria-label={note.file_name}>
      <div className="max-h-[90vh] w-full max-w-xl space-y-3 overflow-y-auto rounded-2xl border border-line bg-[var(--bg)] p-5 text-ink shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="truncate text-lg font-bold">{note.file_name}</h2>
            <p className="text-xs text-mute">{t('readerHint')}</p>
          </div>
          <button type="button" onClick={onClose} className="btn rounded-full border border-line bg-glass2 px-3 py-1.5 text-sm font-semibold text-ink">{t('aiClose')}</button>
        </div>
        {text === null && <p className="text-sm text-mute">{t('aiReading')}</p>}
        {text !== null && !text.trim() && <p className="text-sm text-mute">{t('aiNoText')}</p>}
        {text?.trim() && <ReadAloudButton text={text} />}
        {text?.trim() && <div className="whitespace-pre-wrap break-words text-sm leading-relaxed">{text}</div>}
      </div>
    </div>
  )
}