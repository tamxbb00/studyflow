import { useEffect, useState } from 'react'
import { useLang } from '../i18n/langContext'
import StudyPanel from './StudyPanel'

type Picked = { text: string; x: number; y: number }

/* Select text anywhere (not inside a box you type in) and a small "Ask AI" button appears. It opens the AI pop-up for that text. */
export default function SelectionAsk() {
  const { t } = useLang()
  const [picked, setPicked] = useState<Picked | null>(null)
  const [asking, setAsking] = useState<string | null>(null)

  useEffect(() => {
    let timer = 0
    const check = () => {
      const s = window.getSelection()
      const text = s?.toString().trim() ?? ''
      const node = s?.anchorNode instanceof Element ? s.anchorNode : s?.anchorNode?.parentElement
      if (!s || s.rangeCount === 0 || text.length < 3 || text.length > 2000 || node?.closest('input,textarea,select,[data-no-ask]')) {
        setPicked(null)
        return
      }
      const r = s.getRangeAt(0).getBoundingClientRect()
      setPicked({ text, x: Math.min(Math.max(8, r.left + r.width / 2 - 45), window.innerWidth - 100), y: Math.min(r.bottom + 12, window.innerHeight - 110) })
    }
    const onChange = () => {
      window.clearTimeout(timer)
      timer = window.setTimeout(check, 250)
    }
    document.addEventListener('selectionchange', onChange)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('selectionchange', onChange)
    }
  }, [])

  return (
    <>
      {picked && !asking && (
        <button
          type="button"
          data-no-ask
          onPointerDown={(e) => e.preventDefault()}
          onClick={() => {
            setAsking(picked.text)
            setPicked(null)
            window.getSelection()?.removeAllRanges()
          }}
          className="btn fixed z-40 rounded-full border border-line bg-[var(--bg)] px-4 py-2 text-sm font-bold text-ink shadow-lg"
          style={{ left: picked.x, top: picked.y }}
        >
          ✦ {t('askAiButton')}
        </button>
      )}
      {asking && <StudyPanel title={t('askAiButton')} subtitle={asking} source={t('selectedText')} getText={() => Promise.resolve(asking)} onClose={() => setAsking(null)} />}
    </>
  )
}