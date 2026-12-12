import { Navigate } from 'react-router-dom'
import type { ReactNode } from 'react'
import { useAuth } from '../lib/authContext'
import { useLang } from '../i18n/langContext'

/* Wrap a page with this to make it visible only to signed-in students. */
export default function RequireAuth({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth()
  const { t } = useLang()
  if (loading) return <p className="pt-6 text-center text-mute">{t('loading')}</p>
  if (!user) return <Navigate to="/login" replace />
  return <>{children}</>
}