import { useEffect, useRef, useState } from 'react'
import { useLang } from '../i18n/langContext'
import { filesFromPaste, readClipboard, toFileList } from '../lib/clipboardFiles'

const base = 'btn rounded-xl border border-line bg-glass2 px-4 py-2 text-sm font-semibold text-ink disabled:opacity-50'

/* "Paste" button for any upload section. Press it (or Enter on it) to take a copied picture, file or text from the clipboard.
   If the browser blocks reading the clipboard, it waits a few seconds for Ctrl+V / Paste instead. `onFiles` gets the same list an upload would. */
export default function PasteButton({ onFiles, accept, disabled, className }: { onFiles: (files: FileList) => void; accept: string; disabled?: boolean; className?: string }) {
  const { lang } = useLang()
  const tx = (en: string, ta: string) => (lang === 'ta' ? ta : en)
  const [note, setNote] = useState('')
  const [waiting, setWaiting] = useState(false)
  const cb = useRef(onFiles)
  useEffect(() => {
    cb.current = onFiles
  }, [onFiles])

  useEffect(() => {
    if (!waiting) return
    const onPaste = (e: ClipboardEvent) => {
      const files = filesFromPaste(e, accept)
      if (files.length) {
        e.preventDefault()
        cb.current(toFileList(files))
        setNote('')
      } else setNote(tx('Nothing to paste here. Copy a picture, file or text first.', 'ஒட்ட எதுவும் இல்லை. முதலில் படம், கோப்பு அல்லது உரையை நகலெடுங்கள்.'))
      setWaiting(false)
    }
    const timer = window.setTimeout(() => {
      setWaiting(false)
      setNote('')
    }, 20000)
    document.addEventListener('paste', onPaste)
    return () => {
      document.removeEventListener('paste', onPaste)
      window.clearTimeout(timer)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [waiting, accept])

  async function press() {
    setNote('')
    const files = await readClipboard(accept)
    if (files && files.length) return onFiles(toFileList(files))
    if (files && files.length === 0) return setNote(tx('Nothing to paste here. Copy a picture, file or text first.', 'ஒட்ட எதுவும் இல்லை. முதலில் படம், கோப்பு அல்லது உரையை நகலெடுங்கள்.'))
    setWaiting(true)
    setNote(tx('Now press Ctrl+V (or long-press and Paste).', 'இப்போது Ctrl+V அழுத்துங்கள் (அல்லது அழுத்திப் பிடித்து ஒட்டு).'))
  }

  return (
    <>
      <button type="button" disabled={disabled} onClick={() => void press()} className={className ?? base}>
        📋 {tx('Paste', 'ஒட்டு')}
      </button>
      {note && <span role="status" className="basis-full text-xs text-mute">{note}</span>}
    </>
  )
}