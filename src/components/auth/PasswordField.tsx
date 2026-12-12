import { useState } from 'react'

export default function PasswordField({ id, label, value, onChange, autoComplete, placeholder, error }: {
  id: string; label: string; value: string; onChange: (v: string) => void
  autoComplete: string; placeholder: string; error?: string
}) {
  const [show, setShow] = useState(false)
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">{label}</label>
      <div className="relative">
        <input
          id={id} name={id} type={show ? 'text' : 'password'} className="aub-input pr-12"
          autoComplete={autoComplete} placeholder={placeholder} value={value}
          onChange={(e) => onChange(e.target.value)}
          aria-invalid={error ? 'true' : undefined}
          aria-describedby={error ? `${id}-error` : undefined}
        />
        <button
          type="button" onClick={() => setShow((s) => !s)}
          className="aub-muted absolute right-1.5 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full hover:text-[#E58BB0]"
          aria-label={show ? 'Hide password' : 'Show password'} aria-pressed={show}
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            {show ? (<>
              <path d="M9.88 9.88a3 3 0 1 0 4.24 4.24" />
              <path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68" />
              <path d="M6.61 6.61A13.53 13.53 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61" />
              <path d="m2 2 20 20" />
            </>) : (<>
              <path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z" />
              <circle cx="12" cy="12" r="3" />
            </>)}
          </svg>
        </button>
      </div>
      {error && <p id={`${id}-error`} role="alert" className="aub-accent mt-1.5 text-sm">{error}</p>}
    </div>
  )
}