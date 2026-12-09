import { useCallback, useEffect, useState } from 'react'
import { useLang } from '../i18n/langContext'
import { addMinutes, isReturning, loadLog, streak, weekTotals } from '../lib/focusLog'

const PRESETS = [5, 15, 25, 45]
const button = 'btn rounded-xl border border-line bg-glass2 px-3 py-1.5 text-sm font-semibold text-ink'

function beep() {
  try {
    const ctx = new AudioContext()
    const osc = ctx.createOscillator()
    osc.frequency.value = 660
    osc.connect(ctx.destination)
    osc.start()
    osc.stop(ctx.currentTime + 0.4)
  } catch {
    /* no sound is fine */
  }
}

/* A calm focus timer. "Just 5 minutes" is the easiest way to start. Minutes are recorded on this device. */
export default function FocusTimer() {
  const { t } = useLang()
  const [log, setLog] = useState(loadLog)
  const [minutes, setMinutes] = useState(5)
  const [endAt, setEndAt] = useState<number | null>(null)
  const [left, setLeft] = useState<number | null>(null) // milliseconds left while running or paused
  const [done, setDone] = useState(false)

  const finish = useCallback(
    (m: number) => {
      setEndAt(null)
      setLeft(null)
      setDone(true)
      setLog((old) => addMinutes(old, new Date(), m))
      beep()
    },
    [],
  )

  useEffect(() => {
    if (endAt === null) return
    const id = window.setInterval(() => {
      const remaining = endAt - Date.now()
      if (remaining <= 0) finish(minutes)
      else setLeft(remaining)
    }, 250)
    return () => window.clearInterval(id)
  }, [endAt, minutes, finish])

  const running = endAt !== null
  const paused = !running && left !== null
  const shown = left ?? minutes * 60000
  const mm = String(Math.floor(shown / 60000)).padStart(2, '0')
  const ss = String(Math.floor((shown % 60000) / 1000)).padStart(2, '0')

  const now = new Date()
  const days = streak(log, now)
  const week = weekTotals(log, now)

  function start(m: number) {
    setDone(false)
    setMinutes(m)
    setLeft(m * 60000)
    setEndAt(Date.now() + m * 60000)
  }
  function pause() {
    if (endAt !== null) {
      setLeft(Math.max(0, endAt - Date.now()))
      setEndAt(null)
    }
  }
  function resume() {
    if (left !== null) setEndAt(Date.now() + left)
  }
  function reset() {
    setEndAt(null)
    setLeft(null)
  }

  return (
    <section className="space-y-3 rounded-2xl border border-line bg-glass p-5 backdrop-blur-md">
      <h2 className="text-lg font-bold">{t('focusTitle')}</h2>
      <p className="text-4xl font-bold tabular-nums" role="timer" aria-live="off">{mm}:{ss}</p>

      {!running && !paused && (
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => start(5)} className={`${button} border-ink`}>{t('focusJust5')}</button>
          {PRESETS.slice(1).map((m) => (
            <button key={m} type="button" onClick={() => start(m)} className={button}>{m} {t('focusMin')}</button>
          ))}
        </div>
      )}
      {running && <button type="button" onClick={pause} className={button}>{t('focusPause')}</button>}
      {paused && (
        <div className="flex gap-2">
          <button type="button" onClick={resume} className={button}>{t('focusResume')}</button>
          <button type="button" onClick={reset} className={button}>{t('focusReset')}</button>
        </div>
      )}
      {done && <p className="text-sm text-mute">{t('focusDone', { count: String(minutes) })}</p>}

      <div className="space-y-0.5 text-sm text-mute">
        {isReturning(log, now) ? <p>{t('focusWelcomeBack')}</p> : <p>{t('focusStreak', { count: String(days) })}</p>}
        <p>{t('focusWeek', { thisWeek: String(week.thisWeek), days: String(week.activeDays), lastWeek: String(week.lastWeek) })}</p>
      </div>
    </section>
  )
}