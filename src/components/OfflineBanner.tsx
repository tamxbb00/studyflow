import { useSyncExternalStore } from 'react'
import { useLang } from '../i18n/langContext'

const subscribe = (cb: () => void) => {
  window.addEventListener('online', cb)
  window.addEventListener('offline', cb)
  return () => {
    window.removeEventListener('online', cb)
    window.removeEventListener('offline', cb)
  }
}

/* A thin bar that appears when the phone has no internet. */
export default function OfflineBanner() {
  const { t } = useLang()
  const online = useSyncExternalStore(subscribe, () => navigator.onLine, () => true)
  if (online) return null
  return <p role="status" className="relative z-30 bg-glass px-4 py-1.5 text-center text-xs text-mute backdrop-blur-md">{t('offlineBanner')}</p>
}