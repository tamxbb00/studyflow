import { useState } from 'react'
import { useLang } from '../i18n/langContext'
import { defaultDeadline, nowMinutes } from '../lib/deadline'
import { fmt, toMin, type Plan } from '../lib/plan'
import { MAX_TASKS_PER_DAY } from '../lib/useTasks'

type Row = { title: string; deadline: string }
const field = 'rounded-xl border border-line bg-glass2 px-3 py-2 text-sm text-ink outline-none focus:border-ink'

/* Once a day, while there are no tasks yet: "What will you finish today?" Every task gets a finish-by time on the same day. */
export default function DailyAsk({
  plan,
  now,
  onSave,
  onSkip,
}: {
  plan: Plan
  now: Date
  onSave: (items: Row[]) => Promise<string | null>
  onSkip: () => void
}) {
  const { t } = useLang()
  const fallback = defaultDeadline(now)
  const [rows, setRows] = useState<Row[]>(() => Array.from({ length: MAX_TASKS_PER_DAY }, () => ({ title: '', deadline: fallback })))
  const [message, setMessage] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  const hour = now.getHours()
  const greeting = hour < 12 ? t('askMorning') : hour < 17 ? t('askAfternoon') : t('askEvening')
  const study = plan.blocks.filter((b) => b.kind === 'study')

  const set = (i: number, change: Partial<Row>) => setRows((old) => old.map((r, k) => (k === i ? { ...r, ...change } : r)))

  function fromPlan() {
    setRows(
      Array.from({ length: MAX_TASKS_PER_DAY }, (_, i) => {
        const b = study[i]
        return b ? { title: `${t('askStudy')} ${b.subject ?? ''}`.trim(), deadline: fmt(b.to) } : { title: '', deadline: fallback }
      }),
    )
  }

  async function save() {
    const items = rows.filter((r) => r.title.trim())
    if (items.length === 0) return
    for (const r of items) {
      const at = toMin(r.deadline)
      if (at === null || at <= nowMinutes(now)) {
        setMessage(t('askDeadlinePast'))
        return
      }
    }
    setBusy(true)
    setMessage(null)
    const problem = await onSave(items.map((r) => ({ title: r.title.trim(), deadline: r.deadline })))
    setBusy(false)
    if (problem) setMessage(t('uploadFailed', { message: problem }))
  }

  return (
    <section className="space-y-3 rounded-2xl border border-ink bg-glass p-5 backdrop-blur-md" aria-label={t('askTitle')}>
      <div>
        <p className="text-sm text-mute">{greeting}</p>
        <h2 className="text-xl font-bold">{t('askTitle')}</h2>
        <p className="mt-1 text-sm text-mute">{t('askHint')}</p>
      </div>
      {rows.map((r, i) => (
        <div key={i} className="flex gap-2">
          <input
            value={r.title}
            onChange={(e) => set(i, { title: e.target.value })}
            maxLength={120}
            placeholder={`${t('askTask')} ${i + 1}`}
            aria-label={`${t('askTask')} ${i + 1}`}
            className={`${field} min-w-0 flex-1`}
          />
          <input type="time" value={r.deadline} onChange={(e) => set(i, { deadline: e.target.value })} aria-label={`${t('askFinishBy')} ${i + 1}`} className={field} />
        </div>
      ))}
      <p className="text-xs text-mute">{t('askFinishByHint')}</p>
      {message && <p className="text-sm text-red-400">{message}</p>}
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={busy || !rows.some((r) => r.title.trim())} onClick={() => void save()} className="btn rounded-xl border border-ink bg-glass2 px-4 py-2 text-sm font-semibold text-ink disabled:opacity-50">
          {t('askSave')}
        </button>
        {study.length > 0 && <button type="button" onClick={fromPlan} className="btn rounded-xl border border-line bg-glass2 px-4 py-2 text-sm font-semibold text-ink">{t('askFromPlan')}</button>}
        <button type="button" onClick={onSkip} className="btn rounded-xl border border-line bg-glass px-4 py-2 text-sm text-mute">{t('askNotToday')}</button>
      </div>
    </section>
  )
}