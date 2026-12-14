import { useState } from 'react'
import Reveal from '../components/Reveal'
import { useLang } from '../i18n/langContext'
import { attendance, GRADES, gpa, neededAverage, type Scale } from '../lib/calc'

type Row = { credits: string; grade: string }
const field = 'w-full rounded-xl border border-line bg-glass2 px-3 py-2 text-sm text-ink outline-none focus:border-ink'
const card = 'space-y-3 rounded-2xl border border-line bg-glass p-5 backdrop-blur-md'
const small = 'btn rounded-xl border border-line bg-glass2 px-3 py-1.5 text-sm font-semibold text-ink'
const num = (s: string): number => (s.trim() === '' || Number.isNaN(Number(s)) ? NaN : Number(s))

/* Study tools for college students: grade point calculator with a target planner, and an attendance calculator. */
export default function Tools() {
  const { t } = useLang()
  const [scale, setScale] = useState<Scale>('anna')
  const [rows, setRows] = useState<Row[]>([{ credits: '', grade: 'O' }, { credits: '', grade: 'O' }, { credits: '', grade: 'O' }])
  const [cur, setCur] = useState('')
  const [done, setDone] = useState('')
  const [left, setLeft] = useState('')
  const [target, setTarget] = useState('')
  const [held, setHeld] = useState('')
  const [attended, setAttended] = useState('')

  const points = Object.fromEntries(GRADES[scale])
  const result = gpa(rows.map((r) => ({ credits: num(r.credits) || 0, point: points[r.grade] ?? 0 })))
  const need = neededAverage(num(cur), num(done), num(left), num(target))
  const att = attendance(num(held), num(attended))

  const setRow = (i: number, change: Partial<Row>) => setRows((old) => old.map((r, k) => (k === i ? { ...r, ...change } : r)))

  return (
    <div className="mx-auto max-w-2xl space-y-5 pt-4">
      <Reveal type="fade-down">
        <h1 className="text-3xl font-bold">{t('toolsTitle')}</h1>
        <p className="mt-1 text-mute">{t('toolsSub')}</p>
      </Reveal>

      <section className={card}>
        <h2 className="text-lg font-bold">{t('gpaTitle')}</h2>
        <div className="flex flex-wrap gap-2">
          {(['anna', 'bdu'] as const).map((s) => (
            <button key={s} type="button" aria-pressed={scale === s} onClick={() => setScale(s)} className={`${small} ${scale === s ? 'border-ink' : ''}`}>
              {s === 'anna' ? t('scaleAnna') : t('scaleBdu')}
            </button>
          ))}
        </div>
        <p className="text-xs text-mute">{t('scaleNote')}</p>
        {rows.map((r, i) => (
          <div key={i} className="flex gap-2">
            <input inputMode="decimal" value={r.credits} onChange={(e) => setRow(i, { credits: e.target.value })} placeholder={t('creditsLabel')} aria-label={`${t('creditsLabel')} ${i + 1}`} className={field} />
            <select value={r.grade} onChange={(e) => setRow(i, { grade: e.target.value })} aria-label={`${t('gradeLabel')} ${i + 1}`} className={field}>
              {GRADES[scale].map(([g]) => <option key={g} value={g}>{g}</option>)}
            </select>
          </div>
        ))}
        <button type="button" onClick={() => setRows((o) => [...o, { credits: '', grade: 'O' }])} className={small}>{t('addRow')}</button>
        <p className="text-lg font-semibold">{t('gpaResult')}: {result === null ? '–' : result.toFixed(2)}</p>
      </section>

      <section className={card}>
        <h2 className="text-lg font-bold">{t('targetTitle')}</h2>
        <div className="grid grid-cols-2 gap-2">
          <input inputMode="decimal" value={cur} onChange={(e) => setCur(e.target.value)} placeholder={t('targetCurrent')} aria-label={t('targetCurrent')} className={field} />
          <input inputMode="decimal" value={done} onChange={(e) => setDone(e.target.value)} placeholder={t('targetDone')} aria-label={t('targetDone')} className={field} />
          <input inputMode="decimal" value={left} onChange={(e) => setLeft(e.target.value)} placeholder={t('targetLeft')} aria-label={t('targetLeft')} className={field} />
          <input inputMode="decimal" value={target} onChange={(e) => setTarget(e.target.value)} placeholder={t('targetGoal')} aria-label={t('targetGoal')} className={field} />
        </div>
        {need !== null && Number.isFinite(need) && (
          <p className="text-sm">
            {need > 10 ? t('targetImpossible') : need <= 0 ? t('targetEasy') : t('targetNeed', { value: need.toFixed(2) })}
          </p>
        )}
      </section>

      <section className={card}>
        <h2 className="text-lg font-bold">{t('attTitle')}</h2>
        <div className="grid grid-cols-2 gap-2">
          <input inputMode="numeric" value={held} onChange={(e) => setHeld(e.target.value)} placeholder={t('attHeld')} aria-label={t('attHeld')} className={field} />
          <input inputMode="numeric" value={attended} onChange={(e) => setAttended(e.target.value)} placeholder={t('attAttended')} aria-label={t('attAttended')} className={field} />
        </div>
        {att && (
          <p className="text-sm">
            {t('attPercent', { value: att.percent.toFixed(1) })}{' '}
            {att.percent >= 75 ? t('attCanMiss', { count: String(att.canMiss) }) : t('attMustAttend', { count: String(att.mustAttend) })}
          </p>
        )}
        <p className="text-xs text-mute">{t('attNote')}</p>
      </section>
    </div>
  )
}