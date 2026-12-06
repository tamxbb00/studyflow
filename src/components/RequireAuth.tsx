import { Navigate } from 'react-router-dom'
import type { ReactNode } from 'react'
import { useAuth } from '../lib/authContext'

/* Wrap a page with this to make it visible only to signed-in students. */
export default function RequireAuth({ children }: { children: ReactNode }) {
  const { user, loading } = useAuth()
  if (loading) return <p className="pt-6 text-center text-mute">Loading...</p>
  if (!user) return <Navigate to="/" replace />
  return <>{children}</>
}