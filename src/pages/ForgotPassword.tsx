import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import AuthShell from '../components/auth/AuthShell'
import CodeField from '../components/auth/CodeField'
import PasswordField from '../components/auth/PasswordField'
import { VenomButton } from '../components/auth/VenomButton'
import { useAuth } from '../lib/authContext'
import { useCooldown } from '../lib/useCooldown'

const PASSWORD_MIN = 8
const CODE_MIN = 6
type Errors = { email?: string; code?: string; password?: string; confirm?: string }

export default function ForgotPassword() {
  const { configProblem, sendResetCode, resetPasswordWithCode } = useAuth()
  const navigate = useNavigate()
  const cooldown = useCooldown()
  const [email, setEmail] = useState('')
  const [sentTo, setSentTo] = useState<string | null>(null)
  const [code, setCode] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [errors, setErrors] = useState<Errors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [info, setInfo] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function sendCode(e: FormEvent) {
    e.preventDefault()
    if (busy) return
    setFormError(null)
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) { setErrors({ email: 'Enter the email of your account.' }); return }
    setErrors({})
    setBusy(true)
    const message = await sendResetCode(email.trim())
    setBusy(false)
    if (message) setFormError(message)
    else { setSentTo(email.trim()); cooldown.start(60) }
  }

  async function resend() {
    if (!sentTo || cooldown.seconds > 0) return
    setFormError(null)
    const message = await sendResetCode(sentTo)
    if (message) setFormError(message)
    else { setInfo('A new code is on its way.'); cooldown.start(60) }
  }

  async function reset(e: FormEvent) {
    e.preventDefault()
    if (busy || !sentTo) return
    const next: Errors = {}
    if (code.length < CODE_MIN) next.code = `Enter the ${CODE_MIN}-digit code from the email.`
    if (password.length < PASSWORD_MIN) next.password = `Use at least ${PASSWORD_MIN} characters.`
    if (confirm !== password) next.confirm = 'The two passwords do not match.'
    setErrors(next)
    setFormError(null)
    setInfo(null)
    if (Object.keys(next).length) return
    setBusy(true)
    const message = await resetPasswordWithCode(sentTo, code, password)
    setBusy(false)
    if (message) setFormError(message)
    else navigate('/dashboard', { replace: true })
  }

  if (sentTo) {
    return (
      <AuthShell title="Reset password | StudyFlow" heading="Set a new password"
        intro={`We sent a ${CODE_MIN}-digit code to ${sentTo}. Enter it with your new password.`}>
        <form onSubmit={reset} noValidate className="aub-rise aub-rise-2 mt-7 flex flex-col gap-5">
          <CodeField value={code} onChange={setCode} error={errors.code} />
          <PasswordField id="password" label="New password" value={password} onChange={setPassword}
            autoComplete="new-password" placeholder="At least 8 characters" error={errors.password} />
          <PasswordField id="confirm" label="Confirm new password" value={confirm} onChange={setConfirm}
            autoComplete="new-password" placeholder="Type it again" error={errors.confirm} />
          {info && <p role="status" className="aub-muted text-sm">{info}</p>}
          {(formError || configProblem) && <p role="alert" className="aub-accent text-sm">{formError ?? configProblem}</p>}
          <div className="flex justify-center">
            <VenomButton type="submit" tone="rose" ariaLabel="Reset password">Reset password</VenomButton>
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
        </form>
      </AuthShell>
    )
  }

  return (
    <AuthShell title="Forgot password | StudyFlow" heading="Forgot your password?"
      intro="Enter your account email and we will send you a code to set a new one.">
      <form onSubmit={sendCode} noValidate className="aub-rise aub-rise-2 mt-7 flex flex-col gap-5">
        <div>
          <label htmlFor="email" className="mb-1.5 block text-sm font-medium">Email</label>
          <input id="email" name="email" type="email" className="aub-input" autoComplete="email"
            autoCapitalize="none" spellCheck={false} placeholder="you@example.com" value={email}
            onChange={(e) => setEmail(e.target.value)}
            aria-invalid={errors.email ? 'true' : undefined}
            aria-describedby={errors.email ? 'email-error' : undefined} />
          {errors.email && <p id="email-error" role="alert" className="aub-accent mt-1.5 text-sm">{errors.email}</p>}
        </div>
        {(formError || configProblem) && <p role="alert" className="aub-accent text-sm">{formError ?? configProblem}</p>}
        <div className="flex justify-center">
          <VenomButton type="submit" tone="rose" ariaLabel="Send code">Send code</VenomButton>
        </div>
        <p className="aub-muted text-center text-sm">
          Remembered it? <Link to="/login" className="aub-link">Back to sign in</Link>
        </p>
      </form>
    </AuthShell>
  )
}