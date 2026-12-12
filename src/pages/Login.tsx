import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import AuthShell from '../components/auth/AuthShell'
import GoogleButton from '../components/auth/GoogleButton'
import PasswordField from '../components/auth/PasswordField'
import { VenomButton } from '../components/auth/VenomButton'
import { useAuth } from '../lib/authContext'

type Errors = { email?: string; password?: string }

/* If Google or Supabase sent the student back with an error, it is in the address bar. */
function readAuthError(): string | null {
  const fromHash = new URLSearchParams(window.location.hash.replace(/^#/, ''))
  const fromQuery = new URLSearchParams(window.location.search)
  return fromHash.get('error_description') ?? fromQuery.get('error_description')
}

export default function Login() {
  const { user, loading, configured, configProblem, signInWithGoogle, signInWithEmail } = useAuth()
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [errors, setErrors] = useState<Errors>({})
  const [formError, setFormError] = useState<string | null>(readAuthError)
  const [busy, setBusy] = useState(false)

  if (!loading && user) return <Navigate to="/dashboard" replace />

  async function google() {
    setFormError(null)
    setBusy(true)
    const message = await signInWithGoogle()
    if (message) {
      setFormError(message)
      setBusy(false)
    } /* otherwise the browser is leaving for Google */
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (busy) return
    const next: Errors = {}
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) next.email = 'Enter the email you signed up with.'
    if (!password) next.password = 'Enter your password.'
    setErrors(next)
    setFormError(null)
    if (next.email || next.password) return
    setBusy(true)
    const message = await signInWithEmail(email.trim(), password)
    setBusy(false)
    if (message) setFormError(message)
    else navigate('/dashboard', { replace: true })
  }

  return (
    <AuthShell
      title="Sign in | StudyFlow"
      heading="Welcome back"
      intro="Sign in to pick up your study plan, notes and revision where you left off."
    >
      <div className="aub-rise aub-rise-2 mt-7 flex flex-col gap-5">
        <GoogleButton label="Continue with Google" onClick={google} disabled={busy || !configured} />

        <div className="aub-or" aria-hidden="true">
          or
        </div>

        <form onSubmit={submit} noValidate className="flex flex-col gap-5">
          <div>
            <label htmlFor="email" className="mb-1.5 block text-sm font-medium">
              Email
            </label>
            <input
              id="email"
              name="email"
              type="email"
              className="aub-input"
              autoComplete="email"
              autoCapitalize="none"
              spellCheck={false}
              placeholder="you@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={errors.email ? 'true' : undefined}
              aria-describedby={errors.email ? 'email-error' : undefined}
            />
            {errors.email && (
              <p id="email-error" role="alert" className="aub-accent mt-1.5 text-sm">
                {errors.email}
              </p>
            )}
          </div>

          <PasswordField
            id="password"
            label="Password"
            value={password}
            onChange={setPassword}
            autoComplete="current-password"
            placeholder="Your password"
            error={errors.password}
          />
          <div className="-mt-3 text-right text-sm">
            <Link to="/forgot-password" className="aub-link">
              Forgot password?
            </Link>
          </div>

          {(formError || configProblem) && (
            <p role="alert" className="aub-accent text-sm">
              {formError ?? configProblem}
            </p>
          )}

          <div className="mt-1 flex justify-center">
            <VenomButton type="submit" tone="rose" ariaLabel="Sign in">
              Sign in
            </VenomButton>
          </div>
        </form>

        <p className="aub-muted text-center text-sm">
          New to StudyFlow?{' '}
          <Link to="/signup" className="aub-link">
            Create an account
          </Link>
        </p>
      </div>
    </AuthShell>
  )
}