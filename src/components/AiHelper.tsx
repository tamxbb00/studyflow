import { useLang } from '../i18n/langContext'
import { loadNoteText } from '../lib/noteText'
import type { Note } from '../lib/useNotes'
import StudyPanel from './StudyPanel'

/* The AI pop-up for one saved note. */
export default function AiHelper({ note, onClose }: { note: Note; onClose: () => void }) {
  const { t } = useLang()
  return <StudyPanel title={t('aiTitle')} subtitle={note.file_name} source={note.file_name} noteId={note.id} getText={() => loadNoteText(note)} onClose={onClose} />
}