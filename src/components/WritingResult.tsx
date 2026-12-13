import { useState } from 'react'
import { useLang } from '../i18n/langContext'
import { addCards } from '../lib/cards'
import type { Feedback } from '../lib/useWriting'
import { percent } from '../lib/writingTools'

const button = 'btn rounded-xl border border-line bg-glass2 px-4 py-2 text-sm font-semibold text-ink disabled:opacity-50'

/* The feedback for one answer: score, covered and missed points, model answer, and what to do next.
   `previous` is the percentage of the last attempt at the same question, or null. */
export default function WritingResult({ result, marks, question, previous, onRetry }: { result: Feedback; marks: number; question: string; previous: number | null; onRetry: () => void }) {
  const { t, lang } = useLang()
  const tx = (en: string, ta: string) => (lang === 'ta' ? ta : en)
  const [cards, setCards] = useState<'no' | 'saving' | 'saved'>('no')
  const [copied, setCopied] = useState(false)
  const p = percent(result.score, marks)
  const colour = p >= 75 ? '#22c55e' : p >= 50 ? '#f59e0b' : '#ef4444'
  const verdict =
    p >= 75 ? tx('Strong answer', 'சிறந்த பதில்')
    : p >= 50 ? tx('Good. Add the missed points.', 'நன்று. விடுபட்ட குறிப்புகளைச் சேர்க்கவும்.')
    : tx('Keep practising. Read the model answer, then try again.', 'தொடர்ந்து பயிற்சி செய்யுங்கள். மாதிரி பதிலைப் படித்து மீண்டும் முயலுங்கள்.')

  async function keepMissed() {
    setCards('saving')
    const back = result.missed.map((x) => `• ${x}`).join('\n')
    const problem = await addCards([{ front: question, back }], tx('Writing practice', 'எழுத்துப் பயிற்சி'))
    setCards(problem ? 'no' : 'saved')
  }

  async function copyModel() {
    try {
      await navigator.clipboard.writeText(result.model)
      setCopied(true)
    } catch {
      setCopied(false)
    }
  }

  return (
    <section className="space-y-4 rounded-2xl border border-line bg-glass p-5 backdrop-blur-md">
      <div className="flex items-center gap-4">
        <div
          role="img"
          aria-label={`${p}%`}
          className="grid h-24 w-24 shrink-0 place-items-center rounded-full"
          style={{ background: `conic-gradient(${colour} ${p * 3.6}deg, rgba(128,128,128,0.25) 0deg)` }}
        >
          <div className="grid h-20 w-20 place-items-center rounded-full bg-[#1c1422] text-xl font-bold text-white">{p}%</div>
        </div>
        <div className="min-w-0 space-y-1">
          <p className="text-lg font-bold">{verdict}</p>
          <p className="text-sm">{t('writeEstimate', { score: String(result.score), marks: String(marks) })}</p>
          {previous !== null && (
            <p className="text-sm text-mute">
              {tx('Last try', 'முந்தைய முயற்சி')}: {previous}% → {p}%
            </p>
          )}
        </div>
      </div>

      {result.matched.length > 0 && (
        <div>
          <h3 className="font-semibold">✅ {t('writeMatched')}</h3>
          <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">
            {result.matched.map((x, i) => <li key={i}>{x}</li>)}
          </ul>
        </div>
      )}
      {result.missed.length > 0 && (
        <div>
          <h3 className="font-semibold">❗ {t('writeMissed')}</h3>
          <ul className="mt-1 list-disc space-y-1 pl-5 text-sm">
            {result.missed.map((x, i) => <li key={i}>{x}</li>)}
          </ul>
        </div>
      )}
      {result.structure && (
        <div>
          <h3 className="font-semibold">{t('writeStructure')}</h3>
          <p className="mt-1 text-sm">{result.structure}</p>
        </div>
      )}
      <details className="rounded-xl border border-line p-3">
        <summary className="cursor-pointer font-semibold">{t('writeModel')}</summary>
        <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed">{result.model}</p>
        <button type="button" onClick={() => void copyModel()} className={`${button} mt-2`}>
          {copied ? tx('Copied', 'நகலெடுக்கப்பட்டது') : tx('Copy', 'நகலெடு')}
        </button>
      </details>

      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={onRetry} className={button}>🔁 {tx('Try this question again', 'இந்தக் கேள்வியை மீண்டும் எழுது')}</button>
        {result.missed.length > 0 && (
          <button type="button" disabled={cards !== 'no'} onClick={() => void keepMissed()} className={button}>
            {cards === 'saved' ? tx('Saved for revision ✓', 'திருப்புதலில் சேமிக்கப்பட்டது ✓') : tx('Revise missed points later', 'விடுபட்டவற்றைப் பிறகு திருப்புக')}
          </button>
        )}
      </div>
      <p className="text-xs text-mute">{t('writeNotice')}</p>
    </section>
  )
}