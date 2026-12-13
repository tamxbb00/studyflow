/* Box for the code from the email: digits only, phones offer the number keypad and the email code. */
export default function CodeField({ value, onChange, error }: {
  value: string
  onChange: (v: string) => void
  error?: string
}) {
  return (
    <div>
      <label htmlFor="code" className="mb-1.5 block text-sm font-medium">Code from your email</label>
      <input
        id="code"
        name="code"
        type="text"
        inputMode="numeric"
        pattern="[0-9]*"
        autoComplete="one-time-code"
        maxLength={8}
        className="aub-input text-center text-2xl tracking-[0.5em]"
        placeholder="000000"
        value={value}   
        onChange={(e) => onChange(e.target.value.replace(/\D/g, ''))}
        aria-invalid={error ? 'true' : undefined}
        aria-describedby={error ? 'code-error' : undefined}
      />
      {error && <p id="code-error" role="alert" className="aub-accent mt-1.5 text-sm">{error}</p>}
    </div>
  )
}