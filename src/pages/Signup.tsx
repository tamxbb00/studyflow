import { useState, type FormEvent } from 'react'
import { Link, Navigate, useNavigate } from 'react-router-dom'
import AuthShell from '../components/auth/AuthShell'
import CodeField from '../components/auth/CodeField'
import GoogleButton from '../components/auth/GoogleButton'
import PasswordField from '../components/auth/PasswordField'
import { VenomButton } from '../components/auth/VenomButton'
import { useAuth } from '../lib/authContext'
import { useCooldown } from '../lib/useCooldown'

const PASSWORD_MIN = 8
const CODE_MIN = 6
type Errors = { name?: string; email?: string; password?: string; confirm?: string }

export default function Signup() {
  const { user, loading, configured, configProblem, signInWithGoogle, signUpWithEmail, verifySignupCode, resendSignupCode } = useAuth()
  const navigate = useNavigate()
  const cooldown = useCooldown()
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [errors, setErrors] = useState<Errors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  /* step 2: the email the code was sent to */
  const [sentTo, setSentTo] = useState<string | null>(null)
  const [code, setCode] = useState('')
  const [codeError, setCodeError] = useState<string | undefined>()
  const [info, setInfo] = useState<string | null>(null)

  if (!loading && user) return <Navigate to="/dashboard" replace />

  async function google() {
    setFormError(null)
    setBusy(true)
    const message = await signInWithGoogle()
    if (message) { setFormError(message); setBusy(false) }
  }

  async function submit(e: FormEvent) {
    e.preventDefault()
    if (busy) return
    const next: Errors = {}
    if (name.trim().length < 2) next.name = 'Enter your name (at least 2 letters).'
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) next.email = 'Enter a valid email address.'
    if (password.length < PASSWORD_MIN) next.password = `Use at least ${PASSWORD_MIN} characters.`
    if (confirm !== password) next.confirm = 'The two passwords do not match.'
    setErrors(next)
    setFormError(null)
    if (Object.keys(next).length) return
    setBusy(true)
    const result = await signUpWithEmail(name.trim(), email.trim(), password)
    setBusy(false)
    if (result.status === 'error') setFormError(result.message)
    else if (result.status === 'check-email') {
      setSentTo(email.trim())
      cooldown.start(60)
    } else navigate('/dashboard', { replace: true })
  }

  async function verify(e: FormEvent) {
    e.preventDefault()
    if (busy || !sentTo) return
    setInfo(null)
    if (code.length < CODE_MIN) { setCodeError(`Enter the ${CODE_MIN}-digit code from the email.`); return }
    setCodeError(undefined)
    setBusy(true)
    const message = await verifySignupCode(sentTo, code)
    setBusy(false)
    if (message) setCodeError(message)
    else navigate('/dashboard', { replace: true })
  }

  async function resend() {
    if (!sentTo || cooldown.seconds > 0) return
    setCodeError(undefined)
    const message = await resendSignupCode(sentTo)
    if (message) setCodeError(message)
    else { setInfo('A new code is on its way.'); cooldown.start(60) }
  }

  if (sentTo) {
    return (
      <AuthShell title="Enter your code | StudyFlow" heading="Check your email"
        intro={`We sent a ${CODE_MIN}-digit code to ${sentTo}. Type it below to finish creating your account.`}>
        <form onSubmit={verify} noValidate className="aub-rise aub-rise-2 mt-7 flex flex-col gap-5">
          <CodeField value={code} onChange={setCode} error={codeError} />
          {info && <p role="status" className="aub-muted text-sm">{info}</p>}
          <div className="flex justify-center">
            <VenomButton type="submit" tone="rose" ariaLabel="Verify">Verify</VenomButton>
          </div>
          <p className="aub-muted text-center text-sm">
            Did not get it? Check your spam folder or{' '}
            {cooldown.seconds > 0 ? (
              <span>resend in {cooldown.seconds}s</span>
            ) : (
              <button type="button" onClick={resend} className="aub-link">send a new code</button>
            )}
            .
          </p>
          <p className="aub-muted text-center text-sm">
            Wrong email?{' '}
            <button type="button" onClick={() => { setSentTo(null); setCode(''); setCodeError(undefined); setInfo(null) }} className="aub-link">
              Go back
            </button>
          </p>
        </form>
      </AuthShell>
    )
  }

  return (
    <AuthShell title="Create account | StudyFlow" heading="Create your account"
      intro="Free for every student. Set up your study plan in a minute.">
      <div className="aub-rise aub-rise-2 mt-7 flex flex-col gap-5">
        <GoogleButton label="Sign up with Google" onClick={google} disabled={busy || !configured} />
        <div className="aub-or" aria-hidden="true">or use your email</div>
        <form onSubmit={submit} noValidate className="flex flex-col gap-5">
          <div>
            <label htmlFor="name" className="mb-1.5 block text-sm font-medium">Name</label>
            <input id="name" name="name" type="text" className="aub-input" autoComplete="name" maxLength={60}
              placeholder="Your name" value={name} onChange={(e) => setName(e.target.value)}
              aria-invalid={errors.name ? 'true' : undefined}
              aria-describedby={errors.name ? 'name-error' : undefined} />
            {errors.name && <p id="name-error" role="alert" className="aub-accent mt-1.5 text-sm">{errors.name}</p>}
          </div>
          <div>
            <label htmlFor="email" className="mb-1.5 block text-sm font-medium">Email</label>
            <input id="email" name="email" type="email" className="aub-input" autoComplete="email"
              autoCapitalize="none" spellCheck={false} placeholder="you@example.com" value={email}
              onChange={(e) => setEmail(e.target.value)}
              aria-invalid={errors.email ? 'true' : undefined}
              aria-describedby={errors.email ? 'email-error' : undefined} />
            {errors.email && <p id="email-error" role="alert" className="aub-accent mt-1.5 text-sm">{errors.email}</p>}
          </div>
          <PasswordField id="password" label="Password" value={password} onChange={setPassword}
            autoComplete="new-password" placeholder="At least 8 characters" error={errors.password} />
          <PasswordField id="confirm" label="Confirm password" value={confirm} onChange={setConfirm}
            autoComplete="new-password" placeholder="Type it again" error={errors.confirm} />
          {(formError || configProblem) && <p role="alert" className="aub-accent text-sm">{formError ?? configProblem}</p>}
          <div className="mt-1 flex justify-center">
            <VenomButton type="submit" tone="rose" ariaLabel="Create account">Create account</VenomButton>
          </div>
        </form>
        <p className="aub-muted text-center text-sm">
          Already have an account? <Link to="/login" className="aub-link">Sign in</Link>
        </p>
      </div>
    </AuthShell>
  )
}