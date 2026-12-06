import { useState } from 'react'
import { Link } from 'react-router-dom'
import Reveal from '../components/Reveal'
import { useAuth } from '../lib/authContext'
import { useLang } from '../i18n/langContext'

const buttonClass =
  'btn inline-block rounded-2xl border border-line bg-glass2 px-5 py-3 font-semibold text-ink backdrop-blur-md'

/* If Google or Supabase sent the student back with an error, it is in the address bar. */
function readAuthError(): string | null {
  const fromHash = new URLSearchParams(window.location.hash.replace(/^#/, ''))
  const fromQuery = new URLSearchParams(window.location.search)
  return fromHash.get('error_description') ?? fromQuery.get('error_description')
}

export default function Home() {
  const { user, loading, configured, configProblem, error: authError, signInWithGoogle } = useAuth()
  const { t } = useLang()
  const [error, setError] = useState<string | null>(readAuthError)

  const meta = user?.user_metadata as Record<string, string | undefined> | undefined
  const fullName = meta?.full_name ?? meta?.name ?? user?.email ?? ''
  const firstName = fullName.split(' ')[0]

  async function handleSignIn() {
    setError(await signInWithGoogle())
  }

  return (
    <div className="mx-auto max-w-xl space-y-4 pt-6">
      <Reveal type="fade-right">
        <h1 className="text-3xl font-bold">
          {user ? t('welcomeBack', { name: firstName }) : t('welcome')}
        </h1>
      </Reveal>
      <Reveal type="fade-left" delay={150}>
        <p className="text-mute">{t('tagline')}</p>
      </Reveal>
      <Reveal type="zoom-in" delay={300}>
        {loading ? (
          <p className="text-mute">{t('checkingSignIn')}</p>
        ) : user ? (
          <Link to="/dashboard" className={buttonClass}>
            {t('openDashboard')}
          </Link>
        ) : (
          <button
            type="button"
            onClick={handleSignIn}
            disabled={!configured}
            className={`${buttonClass} disabled:opacity-50`}
          >
            {t('signIn')}
          </button>
        )}
      </Reveal>
      {configProblem && <p className="text-sm text-red-400">{configProblem}</p>}
      {authError && <p className="text-sm text-red-400">{t('signInProblem', { message: authError })}</p>}
      {error && <p className="text-sm text-red-400">{t('signInProblem', { message: error })}</p>}
    </div>
  )
}