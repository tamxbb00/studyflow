import { Navigate } from 'react-router-dom'
import type { ReactNode } from 'react'
import { useLang } from '../i18n/langContext'
import { useProfile } from '../lib/useProfile'

/* Wrap a page with this: students who have not answered the sign-up questions yet are sent to /welcome first. */
export default function RequireOnboarded({ children }: { children: ReactNode }) {
  const { t } = useLang()
  const { profile, loading, error } = useProfile()

  if (loading) return <p className="pt-6 text-center text-mute">{t('loading')}</p>
  if (error) return <p className="pt-6 text-center text-sm text-red-400">{error}</p>
  if (profile && !profile.onboarding_done) return <Navigate to="/welcome" replace />
  return <>{children}</>
}