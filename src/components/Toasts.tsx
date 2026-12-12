import { useEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import { useLang } from '../i18n/langContext'
import { onToast, toastText, type ToastEvent } from '../lib/toast'

/* The tick pop-ups: a green tick when an action worked, a red cross when it failed. Tap one to close it. */
export default function Toasts() {
  const { lang } = useLang()
  const [items, setItems] = useState<ToastEvent[]>([])

  useEffect(
    () =>
      onToast((e) => {
        setItems((old) => [...old.slice(-2), e])
        setTimeout(() => setItems((old) => old.filter((x) => x.id !== e.id)), e.kind === 'ok' ? 2600 : 5000)
      }),
    [],
  )

  if (items.length === 0) return null
  return createPortal(
    <div className="pointer-events-none fixed inset-x-0 top-16 z-[60] flex flex-col items-center gap-2 px-4">
      {items.map((x) => (
        <button
          key={x.id}
          type="button"
          role={x.kind === 'ok' ? 'status' : 'alert'}
          onClick={() => setItems((old) => old.filter((y) => y.id !== x.id))}
          className="toast-pop pointer-events-auto flex max-w-sm items-center gap-3 rounded-2xl border border-line bg-[var(--bg)] px-4 py-3 text-left text-sm font-semibold text-ink shadow-2xl"
        >
          <span aria-hidden className={`toast-tick grid h-8 w-8 shrink-0 place-items-center rounded-full ${x.kind === 'ok' ? 'bg-green-500' : 'bg-red-500'}`}>
            <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
              {x.kind === 'ok' ? <path d="M5 12.5l4.5 4.5L19 7.5" /> : <path d="M7 7l10 10M17 7L7 17" />}
            </svg>
          </span>
          <span>{toastText(lang, x.key, x.vars)}</span>
        </button>
      ))}
    </div>,
    document.body,
  )
}