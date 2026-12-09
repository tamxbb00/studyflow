import { useEffect, useRef, useState } from 'react'
import { useLang } from '../i18n/langContext'
import { askAi } from '../lib/askAi'

type Turn = { q: string; a: string; by: string }

/* A round "Ask AI" button at the bottom right of every page. It opens a small chat panel for any study question.
   The AI runs only when the student sends a question. Questions are not saved. */
export default function AskAiButton() {
  const { t, lang } = useLang()
  const [open, setOpen] = useState(false)
  const [q, setQ] = useState('')
  const [busy, setBusy] = useState(false)
  const [turns, setTurns] = useState<Turn[]>([])
  const [problem, setProblem] = useState<string | null>(null)
  const end = useRef<HTMLDivElement>(null)

  useEffect(() => {
    end.current?.scrollIntoView({ block: 'end' })
  }, [turns, busy, open])

  async function send() {
    const question = q.trim()
    if (!question || busy) return
    setBusy(true)
    setProblem(null)
    const r = await askAi({ task: 'ask', text: '', question, lang })
    if (r.ok) {
      setTurns((old) => [...old.slice(-9), { q: question, a: r.answer, by: r.provider }])
      setQ('')
    } else {
      setProblem(
        r.reason === 'limit' ? t('aiLimit') : r.reason === 'signin' ? t('aiSignin') : r.reason === 'network' ? t('aiNetwork') : t('aiUnavailable'),
      )
    }
    setBusy(false)
  }

  return (
    <>
      {open && (
        <div
          data-no-ask
          role="dialog"
          aria-label={t('askAiButton')}
          className="fixed bottom-36 right-4 z-40 flex max-h-[70vh] w-[min(24rem,calc(100vw-2rem))] flex-col rounded-2xl border border-line bg-[var(--bg)] shadow-2xl"
        >
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <p className="font-bold">✦ {t('askAiButton')}</p>
            <button type="button" onClick={() => setOpen(false)} className="btn rounded-full border border-line px-3 py-1 text-sm">
              {lang === 'ta' ? 'மூடு' : 'Close'}
            </button>
          </div>
          <div className="flex-1 space-y-3 overflow-y-auto px-4 py-3 text-sm">
            {turns.length === 0 && (
              <p className="text-mute">
                {lang === 'ta'
                  ? 'படிப்பு தொடர்பான எந்த கேள்வியையும் கேளுங்கள். எடுத்துக்காட்டு: "Derivative என்றால் என்ன?"'
                  : 'Ask any study question. For example: "What is a derivative?"'}
              </p>
            )}
            {turns.map((x, i) => (
              <div key={i} className="space-y-1">
                <p className="font-semibold">{x.q}</p>
                <p className="whitespace-pre-wrap text-ink">{x.a}</p>
                <p className="text-xs text-mute">{x.by}</p>
              </div>
            ))}
            {busy && <p className="text-mute">{lang === 'ta' ? 'யோசிக்கிறது…' : 'Thinking…'}</p>}
            {problem && <p className="text-red-400">{problem}</p>}
            <div ref={end} />
          </div>
          <form
            className="flex gap-2 border-t border-line p-3"
            onSubmit={(e) => {
              e.preventDefault()
              void send()
            }}
          >
            <input
              value={q}
              maxLength={500}
              onChange={(e) => setQ(e.target.value)}
              placeholder={lang === 'ta' ? 'உங்கள் கேள்வி' : 'Your question'}
              className="min-w-0 flex-1 rounded-xl border border-line bg-glass px-3 py-2 text-ink outline-none"
            />
            <button type="submit" disabled={busy || !q.trim()} className="btn rounded-xl border border-ink px-4 py-2 font-semibold disabled:opacity-50">
              {lang === 'ta' ? 'அனுப்பு' : 'Ask'}
            </button>
          </form>
          <p className="px-4 pb-3 text-xs text-mute">
            {lang === 'ta'
              ? 'AI தவறு செய்யலாம். முக்கியமானவற்றை சரிபார்க்கவும். இலவச AI சேவைகள் உரையை மேம்படுத்தப் பயன்படுத்தலாம்.'
              : 'AI can make mistakes, so check important answers. Free AI services may use the text to improve their products.'}
          </p>
        </div>
      )}
      <button
        type="button"
        data-no-ask
        onClick={() => setOpen((v) => !v)}
        aria-label={t('askAiButton')}
        aria-expanded={open}
        className="btn fixed bottom-20 right-4 z-40 flex items-center gap-2 rounded-full border border-ink bg-[var(--bg)] px-4 py-3 text-sm font-bold text-ink shadow-lg"
      >
        ✦ {t('askAiButton')}
      </button>
    </>
  )
}