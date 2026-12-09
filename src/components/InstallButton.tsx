import { useEffect, useState } from 'react'
import { useLang } from '../i18n/langContext'

type InstallEvent = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }

/* "Install StudyFlow": adds the app to the home screen. iPhones have no install button, so they get the steps instead. */
export default function InstallButton() {
  const { t } = useLang()
  const [ev, setEv] = useState<InstallEvent | null>(null)
  const [installed, setInstalled] = useState(() => window.matchMedia('(display-mode: standalone)').matches)

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault()
      setEv(e as InstallEvent)
    }
    const onInstalled = () => setInstalled(true)
    window.addEventListener('beforeinstallprompt', onPrompt)
    window.addEventListener('appinstalled', onInstalled)
    return () => {
      window.removeEventListener('beforeinstallprompt', onPrompt)
      window.removeEventListener('appinstalled', onInstalled)
    }
  }, [])

  if (installed) return <p className="text-sm text-mute">{t('installDone')}</p>
  if (ev) {
    return (
      <button
        type="button"
        onClick={() => {
          void ev.prompt()
          setEv(null)
        }}
        className="btn rounded-xl border border-line bg-glass2 px-4 py-2 text-sm font-semibold text-ink"
      >
        {t('installApp')}
      </button>
    )
  }
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent)
  return <p className="text-sm text-mute">{ios ? t('installIos') : t('installOther')}</p>
}