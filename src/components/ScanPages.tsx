import { useEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useScanText } from '../lib/scanText'
import type { Page } from '../lib/scanPages'

const small = 'min-h-9 min-w-9 rounded-full border border-line bg-black/60 px-3 text-sm text-white disabled:opacity-30'

/* The pages scanned so far: small pictures with the page number, arrows to reorder, a delete button, and a tap to see the page bigger. */
export default function ScanPages({ pages, onMove, onDelete }: { pages: Page[]; onMove: (index: number, by: -1 | 1) => void; onDelete: (id: number) => void }) {
  const s = useScanText()
  const [url, setUrl] = useState<string | null>(null)
  const open = useRef<string | null>(null)

  function view(p: Page) {
    if (open.current) URL.revokeObjectURL(open.current)
    open.current = URL.createObjectURL(p.blob)
    setUrl(open.current)
  }

  function closeView() {
    if (open.current) URL.revokeObjectURL(open.current)
    open.current = null
    setUrl(null)
  }

  useEffect(() => () => {
    if (open.current) URL.revokeObjectURL(open.current)
  }, [])

  return (
    <div>
      <ul className="flex flex-wrap gap-3" aria-label={s('counter', { count: pages.length })}>
        {pages.map((p, i) => (
          <li key={p.id} className="w-28 space-y-1">
            <div className="relative">
              <button type="button" onClick={() => view(p)} aria-label={`${s('view')} ${i + 1}`} className="block w-full">
                <img src={p.thumb} alt="" className="w-28 rounded-lg border border-line" />
              </button>
              <span className="absolute bottom-1 left-1 rounded-full bg-black/70 px-2 text-xs text-white">{i + 1}</span>
              <button type="button" onClick={() => onDelete(p.id)} aria-label={`${s('remove')} ${i + 1}`} className="absolute right-1 top-1 grid h-8 w-8 place-items-center rounded-full bg-black/70 text-xs text-white">✕</button>
            </div>
            <div className="flex justify-between">
              <button type="button" disabled={i === 0} onClick={() => onMove(i, -1)} aria-label={`${s('earlier')}: ${i + 1}`} className={small}>◀</button>
              <button type="button" disabled={i === pages.length - 1} onClick={() => onMove(i, 1)} aria-label={`${s('later')}: ${i + 1}`} className={small}>▶</button>
            </div>
          </li>
        ))}
      </ul>

      {url &&
        createPortal(
          <div role="dialog" aria-label={s('view')} className="fixed inset-0 z-50 flex flex-col items-center justify-center gap-3 bg-black/90 p-4">
            <img src={url} alt="" className="max-h-[80vh] max-w-full rounded-lg" />
            <button type="button" onClick={closeView} className="rounded-xl border border-line bg-black/60 px-5 py-2 text-sm font-semibold text-white">{s('close')}</button>
          </div>,
          document.body,
        )}
    </div>
  )
}