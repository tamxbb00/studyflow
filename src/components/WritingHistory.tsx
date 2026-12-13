import { useState } from 'react'
import { useLang } from '../i18n/langContext'
import type { Attempt } from '../lib/useWriting'
import { percent } from '../lib/writingTools'

const button = 'btn rounded-xl border border-line bg-glass2 px-3 py-2 text-sm font-semibold text-ink disabled:opacity-50'

/* Progress over the last answers, and the list of them. */
export default function WritingHistory({ attempts, error, disabled, onView, onDelete }: {
  attempts: Attempt[] | null
  error: string | null
  disabled: boolean
  onView: (a: Attempt) => void
  onDelete: (a: Attempt) => void
}) {
  const { t, lang } = useLang()
  const tx = (en: string, ta: string) => (lang === 'ta' ? ta : en)
  const [all, setAll] = useState(false)
  const scores = (attempts ?? []).map((a) => percent(a.score, a.marks))
  const average = scores.length ? Math.round(scores.reduce((x, y) => x + y, 0) / scores.length) : 0
  const recent = scores.slice(0, 10).reverse() // oldest on the left

  return (
    <section className="space-y-3 rounded-2xl border border-line bg-glass p-5 backdrop-blur-md">
      <h2 className="font-bold">{t('writeHistory')}</h2>
      {error && <p className="text-sm text-red-400">{t('uploadFailed', { message: error })}</p>}
      {!attempts && !error && <p className="text-sm text-mute">{t('loading')}</p>}
      {attempts && attempts.length === 0 && <p className="text-sm text-mute">{t('writeNoHistory')}</p>}
      {scores.length > 0 && (
        <>
          <div className="grid grid-cols-3 gap-2 text-center">
            {[
              [tx('Answers', 'பதில்கள்'), String(scores.length)],
              [tx('Average', 'சராசரி'), `${average}%`],
              [tx('Best', 'சிறந்தது'), `${Math.max(...scores)}%`],
            ].map(([label, value]) => (
              <div key={label} className="rounded-xl border border-line p-2">
                <p className="text-xl font-bold">{value}</p>
                <p className="text-xs text-mute">{label}</p>
              </div>
            ))}
          </div>
          <div className="flex h-16 items-end gap-1" role="img" aria-label={`${tx('Recent scores', 'சமீபத்திய மதிப்பெண்கள்')}: ${recent.join(', ')}`}>
            {recent.map((s, i) => (
              <div key={i} title={`${s}%`} className="flex-1 rounded-t bg-[#E58BB0]" style={{ height: `${Math.max(s, 4)}%` }} />
            ))}
          </div>
        </>
      )}
      <ul className="space-y-2">
        {(attempts ?? []).slice(0, all ? undefined : 5).map((a) => (
          <li key={a.id} className="flex items-center justify-between gap-2 rounded-xl border border-line px-3 py-2">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{a.question}</p>
              <p className="text-xs text-mute">{a.score} / {a.marks} ({percent(a.score, a.marks)}%) · {new Date(a.created_at).toLocaleDateString()}</p>
            </div>
            <div className="flex shrink-0 gap-2">
              <button type="button" disabled={disabled} onClick={() => onView(a)} className={button}>{t('writeView')}</button>
              <button type="button" disabled={disabled} onClick={() => onDelete(a)} aria-label={tx('Delete', 'நீக்கு')} className={button}>🗑</button>
            </div>
          </li>
        ))}
      </ul>
      {attempts && attempts.length > 5 && (
        <button type="button" onClick={() => setAll(!all)} className={button}>{all ? tx('Show fewer', 'குறைவாகக் காட்டு') : tx('Show all', 'அனைத்தையும் காட்டு')}</button>
      )}
    </section>
  )
}