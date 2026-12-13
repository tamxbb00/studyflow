import { useEffect, useRef, useState } from 'react'
import { useLang } from '../i18n/langContext'
import { canSpeak, hasVoice, speak, stopSpeaking } from '../lib/speech'

/* "Read aloud" for an answer or a note. Tap again to stop. Hidden where the browser cannot speak. */
export default function ReadAloudButton({ text }: { text: string }) {
  const { t, lang } = useLang()
  const [reading, setReading] = useState(false)
  const [noVoice, setNoVoice] = useState(false)
  const mine = useRef(false)

  useEffect(
    () => () => {
      if (mine.current) stopSpeaking()
    },
    [],
  )

  if (!canSpeak()) return null

  function toggle() {
    if (reading) {
      stopSpeaking()
      mine.current = false
      setReading(false)
      return
    }
    if (!hasVoice(lang)) {
      setNoVoice(true)
      return
    }
    setNoVoice(false)
    mine.current = true
    setReading(true)
    speak(text, lang, () => {
      mine.current = false
      setReading(false)
    })
  }

  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <button type="button" onClick={toggle} aria-pressed={reading} className="text-xs font-semibold text-mute underline hover:text-ink">
        {reading ? t('readStop') : t('readAloud')}
      </button>
      {noVoice && <span role="status" className="text-xs text-mute">{t('readNoVoice')}</span>}
    </span>
  )
}