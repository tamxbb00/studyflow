import { useMemo, useState } from 'react'
import { useLang } from '../i18n/langContext'
import { buildPlan, type PlanBlock } from '../lib/plan'

type Props = {
  answers: Record<string, string | undefined>
  dueCards: number
  canUseAsTasks: boolean
  onUseAsTasks: (titles: string[]) => Promise<void>
}

const card = 'space-y-3 rounded-2xl border border-line bg-glass p-5 backdrop-blur-md'

/* "Today's plan": study sessions placed in the free time of the day, from the sign-up answers. Made again each time the app opens. */
export default function StudyPlan({ answers, dueCards, canUseAsTasks, onUseAsTasks }: Props) {
  const { t } = useLang()
  const [now] = useState(() => new Date())
  const [busy, setBusy] = useState(false)
  const plan = useMemo(() => buildPlan(answers, now, dueCards), [answers, now, dueCards])

  function label(b: PlanBlock): string {
    if (b.kind === 'revise') return t('planRevise', { count: String(b.count) })
    if (b.subject) return `${b.subject} (${t('planHard')})`
    return t('planStudyGeneric')
  }

  async function applyAsTasks() {
    setBusy(true)
    await onUseAsTasks(plan.blocks.map((b) => `${label(b)} ${b.start}`))
    setBusy(false)
  }

  return (
    <section className={card}>
      <h2 className="text-lg font-bold">{t('planTitle')}</h2>
      <p className="text-sm text-mute">{plan.schoolDay ? t('planSchoolDay') : t('planFreeDay')}</p>
      {plan.blocks.length === 0 ? (
        <p className="text-sm">{t('planNoTime')}</p>
      ) : (
        <ul className="space-y-2">
          {plan.blocks.map((b) => (
            <li key={b.start} className="flex items-center gap-3 rounded-xl border border-line bg-glass2 px-3 py-2 text-sm">
              <span className="shrink-0 font-semibold tabular-nums">{b.start} – {b.end}</span>
              <span className="min-w-0 flex-1 break-words">{label(b)}</span>
            </li>
          ))}
        </ul>
      )}
      <p className="text-xs text-mute">{t('planNote')}</p>
      {canUseAsTasks && plan.blocks.length > 0 && (
        <button type="button" disabled={busy} onClick={() => void applyAsTasks()} className="btn rounded-xl border border-line bg-glass2 px-4 py-2 text-sm font-semibold text-ink disabled:opacity-50">
          {t('planUse')}
        </button>
      )}
    </section>
  )
}