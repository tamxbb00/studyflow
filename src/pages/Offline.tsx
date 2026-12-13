import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import ReadAloudButton from '../components/ReadAloudButton'
import { useLang } from '../i18n/langContext'
import { listOffline, removeOffline, type OfflineNote } from '../lib/offline'

const button = 'btn rounded-xl border border-line bg-glass2 px-3 py-1.5 text-sm font-semibold text-ink'

/* The notes kept on this device. This page needs no internet and no sign-in check. */
export default function Offline() {
  const { lang } = useLang()
  const tx = (en: string, ta: string) => (lang === 'ta' ? ta : en)
  const [notes, setNotes] = useState<OfflineNote[] | null>(null)
  const [openId, setOpenId] = useState<string | null>(null)

  useEffect(() => {
    void listOffline().then(setNotes)
  }, [])

  async function remove(n: OfflineNote) {
    if (!window.confirm(tx(`Remove the offline copy of ${n.name}?`, `${n.name} ஆஃப்லைன் நகலை நீக்கவா?`))) return
    await removeOffline(n.id)
    setNotes(await listOffline())
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4 pt-4">
      <h1 className="text-2xl font-bold">{tx('Offline notes', 'ஆஃப்லைன் குறிப்புகள்')}</h1>
      <p className="text-sm text-mute">{tx('These open without internet. Tap “Save offline” on any note to add it here. Logging out removes them.', 'இவை இணையம் இல்லாமலும் திறக்கும். எந்தக் குறிப்பிலும் “ஆஃப்லைனில் சேமி” என்பதைத் தட்டவும். வெளியேறினால் நீங்கிவிடும்.')}</p>
      {notes?.length === 0 && (
        <p className="text-sm">
          {tx('Nothing saved yet. ', 'இன்னும் எதுவும் சேமிக்கவில்லை. ')}
          <Link to="/subjects" className="underline">{tx('Go to your subjects', 'உங்கள் பாடங்களுக்குச் செல்')}</Link>
        </p>
      )}
      <ul className="space-y-2">
        {notes?.map((n) => (
          <Item key={n.id} note={n} open={openId === n.id} toggle={() => setOpenId(openId === n.id ? null : n.id)} remove={() => void remove(n)} tx={tx} />
        ))}
      </ul>
    </div>
  )
}

function Item({ note, open, toggle, remove, tx }: { note: OfflineNote; open: boolean; toggle: () => void; remove: () => void; tx: (en: string, ta: string) => string }) {
  const url = useMemo(() => (open ? URL.createObjectURL(note.blob) : null), [open, note])
  useEffect(() => {
    if (url) return () => URL.revokeObjectURL(url)
  }, [url])

  return (
    <li className="space-y-2 rounded-xl border border-line bg-glass px-3 py-2">
      <p className="break-words text-sm font-semibold">{note.name}</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" aria-expanded={open} onClick={toggle} className={button}>{open ? tx('Close', 'மூடு') : tx('Open', 'திற')}</button>
        <button type="button" onClick={remove} className={button}>{tx('Remove', 'நீக்கு')}</button>
      </div>
      {url && (
        <div className="space-y-2">
          {note.mime.startsWith('image/') && <img src={url} alt={note.name} className="w-full rounded-xl" />}
          <div className="flex flex-wrap gap-2">
            {note.mime === 'application/pdf' && <a href={url} target="_blank" rel="noopener" className={button}>{tx('View PDF', 'PDF பார்')}</a>}
            <a href={url} download={note.name} className={button}>{tx('Download file', 'கோப்பைப் பதிவிறக்கு')}</a>
          </div>
          {note.text.trim() && (
            <>
              <ReadAloudButton text={note.text} />
              <div className="max-h-[60vh] overflow-y-auto whitespace-pre-wrap break-words rounded-xl border border-line p-3 text-sm leading-relaxed">{note.text}</div>
            </>
          )}
        </div>
      )}
    </li>
  )
}