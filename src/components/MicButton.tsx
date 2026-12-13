import { useEffect, useRef, useState } from 'react'
import { useLang } from '../i18n/langContext'
import { canListen, listen } from '../lib/speech'

/* A microphone button: the student speaks and the words appear in the box. Hidden where the browser cannot listen. */
export default function MicButton({
  onStart,
  onText,
  onMessage,
}: {
  onStart?: () => void
  onText: (heard: string) => void
  onMessage?: (message: string | null) => void
}) {
  const { t, lang } = useLang()
  const [on, setOn] = useState(false)
  const stop = useRef<(() => void) | null>(null)

  useEffect(() => () => stop.current?.(), [])

  if (!canListen()) return null

  function toggle() {
    if (on) {
      stop.current?.()
      return
    }
    onStart?.()
    onMessage?.(t('micListening'))
    setOn(true)
    stop.current = listen(lang, onText, (error) => {
      setOn(false)
      stop.current = null
      if (error === 'not-allowed' || error === 'service-not-allowed') onMessage?.(t('micDenied'))
      else if (error) onMessage?.(t('micFailed'))
      else onMessage?.(null)
    })
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={on}
      aria-label={on ? t('micStop') : t('micStart')}
      title={on ? t('micStop') : t('micStart')}
      className={`btn rounded-xl border bg-glass2 px-3 py-3 text-ink ${on ? 'animate-pulse border-red-400' : 'border-line'}`}
    >
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <rect x="9" y="2" width="6" height="12" rx="3" />
        <path d="M5 11a7 7 0 0 0 14 0M12 18v4" />
      </svg>
    </button>
  )
}