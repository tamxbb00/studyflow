import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import Reveal from '../components/Reveal'
import { useLang } from '../i18n/langContext'
import { checkMcq, type McqResult } from '../lib/mcqAi'
import { MCQ_TARGET, quizKey } from '../lib/mcqProgress'
import { useMcqProgress } from '../lib/useMcqProgress'

const field = 'w-full rounded-xl border border-line bg-glass2 px-3 py-2 text-sm text-ink outline-none focus:border-ink'
const card = 'space-y-3 rounded-2xl border border-line bg-glass p-5 backdrop-blur-md'
const small = 'btn rounded-xl border border-line bg-glass2 px-4 py-2 text-sm font-semibold text-ink'

const TEXT = {
  en: {
    title: 'MCQ practice checker',
    sub: 'Paste the link of a practice quiz your teacher or friends made (a public Google Form). StudyFlow reads the questions and suggests answers with reasons, so you can learn from them.',
    note: 'For practice only. Do not use it for graded or official tests. AI can be wrong, so check the reason and your notes before you trust an answer.',
    link: 'Google Form link',
    or: 'Or paste the questions (1. question, then A) B) C) D) lines)',
    go: 'Find answers',
    busy: 'Reading the quiz and checking answers…',
    answers: 'Answers',
    verify: 'Not sure, please verify',
    unsure: 'not sure, recheck',
    sure: 'Both AIs agree',
    single: 'Checked by one AI only',
    back: 'Go to the Google Form →',
    left: 'checks left today',
    again: 'Check another quiz',
    e: {
      signin: 'Please sign in again.',
      limit: 'You used all checks for today. Try again tomorrow.',
      unavailable: 'The AI helper is busy right now. Try again in a minute.',
      network: 'No internet connection.',
      bad: 'Add a link or paste some questions first.',
      badlink: 'Only public Google Form links (docs.google.com/forms or forms.gle) work.',
      private: 'This form needs a sign-in or is not public. Paste the questions as text instead.',
      noquestions: 'No multiple-choice questions were found. Paste them as text, one by one.',
    },
  },
  ta: {
    title: 'MCQ பயிற்சி சரிபார்ப்பு',
    sub: 'ஆசிரியர் அல்லது நண்பர்கள் உருவாக்கிய பயிற்சி வினாடி வினாவின் (பொது Google Form) இணைப்பை ஒட்டுங்கள். StudyFlow கேள்விகளைப் படித்து, காரணத்துடன் பதில்களைப் பரிந்துரைக்கும்.',
    note: 'பயிற்சிக்கு மட்டும். மதிப்பெண் தேர்வுகள் அல்லது அதிகாரப்பூர்வ தேர்வுகளுக்குப் பயன்படுத்த வேண்டாம். AI தவறாகலாம்; காரணத்தையும் உங்கள் குறிப்புகளையும் சரிபாருங்கள்.',
    link: 'Google Form இணைப்பு',
    or: 'அல்லது கேள்விகளை ஒட்டுங்கள் (1. கேள்வி, பின் A) B) C) D) வரிகள்)',
    go: 'பதில்களைக் காண்',
    busy: 'வினாடி வினாவைப் படித்து பதில்களைச் சரிபார்க்கிறது…',
    answers: 'பதில்கள்',
    verify: 'உறுதியில்லை, சரிபாருங்கள்',
    unsure: 'உறுதியில்லை, மீண்டும் சரிபாருங்கள்',
    sure: 'இரண்டு AI-யும் ஒத்துப்போகின்றன',
    single: 'ஒரு AI மட்டும் சரிபார்த்தது',
    back: 'Google Form-க்குச் செல் →',
    left: 'சரிபார்ப்புகள் இன்று மீதம்',
    again: 'மற்றொரு வினாடி வினா',
    e: {
      signin: 'மீண்டும் உள்நுழையுங்கள்.',
      limit: 'இன்றைய சரிபார்ப்புகள் முடிந்தன. நாளை முயலுங்கள்.',
      unavailable: 'AI உதவியாளர் இப்போது பிசி. ஒரு நிமிடம் கழித்து முயலுங்கள்.',
      network: 'இணைய இணைப்பு இல்லை.',
      bad: 'முதலில் இணைப்பை அல்லது கேள்விகளை இடுங்கள்.',
      badlink: 'பொது Google Form இணைப்புகள் மட்டுமே (docs.google.com/forms அல்லது forms.gle).',
      private: 'இந்தப் படிவத்திற்கு உள்நுழைவு தேவை அல்லது பொதுவானதல்ல. கேள்விகளை உரையாக ஒட்டுங்கள்.',
      noquestions: 'பல தேர்வு கேள்விகள் கிடைக்கவில்லை. உரையாக ஒட்டுங்கள்.',
    },
  },
} as const

const label = (q: { options: string[] }, picks: number[]): string => picks.map((c) => `${String.fromCharCode(64 + c)}) ${q.options[c - 1]}`).join(', ')

/* Practice MCQ checker: a public Google Form link (or pasted questions) in, numbered answers with reasons and a link back out. */
export default function Mcq() {
  const { lang } = useLang()
  const s = TEXT[lang === 'ta' ? 'ta' : 'en']
  const [params] = useSearchParams()
  const subject = (params.get('subject') ?? '').slice(0, 120)
  const subjectKey = (params.get('key') ?? '').slice(0, 200)
  const { counts, record } = useMcqProgress()
  const [link, setLink] = useState('')
  const [text, setText] = useState('')
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<McqResult | null>(null)

  const run = async () => {
    setBusy(true)
    setResult(null)
    const r = await checkMcq(link.trim() ? { link: link.trim() } : { text })
    setResult(r)
    if (r.ok && subjectKey) await record(subjectKey, quizKey(link.trim() || text))
    setBusy(false)
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5 pt-4">
      <Reveal type="fade-down">
        <h1 className="text-3xl font-bold">{s.title}</h1>
        {subject && (
          <p className="mt-1 font-semibold">
            {subject}
            {subjectKey && counts && ` · ${Math.min(MCQ_TARGET, counts[subjectKey] ?? 0)} / ${MCQ_TARGET}`}
          </p>
        )}
        <p className="mt-1 text-mute">{s.sub}</p>
      </Reveal>

      <section className={card}>
        <p className="rounded-xl border border-line bg-glass2 p-3 text-sm">{s.note}</p>
        <label className="block text-sm font-semibold" htmlFor="mcq-link">{s.link}</label>
        <input id="mcq-link" type="url" inputMode="url" value={link} onChange={(e) => setLink(e.target.value)} placeholder="https://docs.google.com/forms/d/e/…/viewform" className={field} />
        <label className="block text-sm font-semibold" htmlFor="mcq-text">{s.or}</label>
        <textarea id="mcq-text" rows={6} value={text} onChange={(e) => setText(e.target.value)} className={field} />
        <button type="button" disabled={busy || (!link.trim() && text.trim().length < 10)} onClick={() => void run()} className={`${small} disabled:opacity-50`}>
          {busy ? s.busy : s.go}
        </button>
      </section>

      {result && !result.ok && (
        <p role="alert" className="rounded-xl border border-line bg-glass p-4 text-sm">{s.e[result.reason]}</p>
      )}

      {result && result.ok && (
        <section className={card} aria-live="polite">
          <h2 className="text-lg font-bold">{s.answers}</h2>
          <ol className="space-y-4">
            {result.questions.map((q) => {
              const a = result.answers.find((x) => x.n === q.n)
              return (
                <li key={q.n} className="space-y-1">
                  <p className="font-semibold">{q.n}. {q.question}</p>
                  {a ? (
                    <>
                      <p className="text-sm">
                        <span className="font-bold">
                          {a.status === 'unsure' && a.alt.length > 0
                            ? `(${label(q, a.choice)} ${lang === 'ta' ? 'அல்லது' : 'or'} ${label(q, a.alt)}) ${s.unsure}`
                            : label(q, a.choice)}
                        </span>
                      </p>
                      {a.status === 'unsure' && a.alt.length > 0 ? null : a.why && <p className="text-sm text-mute">{a.why}</p>}
                      {a.status === 'unsure' && <p className="text-xs font-semibold">⚠ {s.verify}</p>}
                      {a.status === 'sure' && result.compared && <p className="text-xs text-mute">✓ {s.sure}</p>}
                      {a.status === 'single' && <p className="text-xs text-mute">{s.single}</p>}
                    </>
                  ) : (
                    <p className="text-xs font-semibold">⚠ {s.verify}</p>
                  )}
                </li>
              )
            })}
          </ol>
          <div className="flex flex-wrap items-center gap-2 pt-2">
            {result.link && (
              <a href={result.link} target="_blank" rel="noopener noreferrer" className={small}>{s.back}</a>
            )}
            <button type="button" className={small} onClick={() => { setResult(null); setLink(''); setText('') }}>{s.again}</button>
            <span className="text-xs text-mute">{result.remaining} {s.left}</span>
          </div>
        </section>
      )}
    </div>
  )
}