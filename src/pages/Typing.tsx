import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import Reveal from '../components/Reveal'
import { useM } from '../i18n/more'
import { TYPING_SETS } from '../data/workouts'
import { readJson, writeJson } from '../lib/localStat'

const box = 'space-y-3 rounded-2xl border border-line bg-glass p-5 backdrop-blur-md'
const button = 'btn rounded-xl border border-line bg-glass2 px-4 py-2 text-sm font-semibold disabled:opacity-50'
const BEST_KEY = 'studyflow-typing-best'

type Result = { wpm: number; acc: number; best: boolean }

/* Typing practice: type the line, speed and accuracy are counted at the end. Best scores stay on this device. */
export default function Typing() {
  const m = useM()
  const [setId, setSetId] = useState(TYPING_SETS[0].id)
  const [round, setRound] = useState(0)
  const [typed, setTyped] = useState('')
  const [result, setResult] = useState<Result | null>(null)
  const start = useRef(0)
  const strokes = useRef(0)
  const wrong = useRef(0)
  const input = useRef<HTMLInputElement>(null)

  const set = TYPING_SETS.find((s) => s.id === setId) ?? TYPING_SETS[0]
  const text = set.texts[round % set.texts.length]
  const bests = readJson<Record<string, number>>(BEST_KEY, {})

  function reset(nextRound: number) {
    setRound(nextRound)
    setTyped('')
    setResult(null)
    start.current = 0
    strokes.current = 0
    wrong.current = 0
    input.current?.focus()
  }

  useEffect(() => {
    input.current?.focus()
  }, [setId])

  function change(value: string, now: number) {
    if (result) return
    const v = value.slice(0, text.length)
    if (v.length > typed.length) {
      if (start.current === 0) start.current = now || 1
      for (let i = typed.length; i < v.length; i++) {
        strokes.current++
        if (v[i] !== text[i]) wrong.current++
      }
    }
    setTyped(v)
    if (v.length === text.length) {
      const minutes = Math.max((now - start.current) / 60000, 1 / 600)
      const wpm = Math.round(text.length / 5 / minutes)
      const acc = Math.round(((strokes.current - wrong.current) / Math.max(strokes.current, 1)) * 100)
      const best = wpm > (bests[setId] ?? 0) && acc >= 90
      if (best) writeJson(BEST_KEY, { ...bests, [setId]: wpm })
      setResult({ wpm, acc, best })
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5 pt-4">
      <Link to="/dashboard" className="backlink text-sm text-mute hover:text-ink">{m('vBack')}</Link>
      <Reveal type="fade-down">
        <h1 className="text-3xl font-bold">{m('tyTitle')}</h1>
        <p className="mt-1 text-mute">{m('tySub')}</p>
      </Reveal>

      <section className={box}>
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-sm font-semibold">{m('tySet')}</span>
          {TYPING_SETS.map((s) => (
            <button key={s.id} type="button" onClick={() => { setSetId(s.id); reset(0) }} aria-pressed={s.id === setId} className={`${button} ${s.id === setId ? 'border-ink' : ''}`}>{s.label}</button>
          ))}
        </div>
        {bests[setId] ? <p className="text-xs text-mute">{m('tyBest', { wpm: bests[setId] })}</p> : null}

        <div onClick={() => input.current?.focus()} className="cursor-text rounded-xl border border-line bg-glass2 p-4 font-mono text-lg leading-relaxed" aria-label={m('tyFocus')}>
          {[...text].map((ch, i) => {
            const state = i >= typed.length ? 'text-mute' : typed[i] === ch ? 'text-ink' : 'bg-red-500/30 text-red-400'
            return <span key={i} className={`${state} ${i === typed.length ? 'border-b-2 border-ink' : ''}`}>{ch}</span>
          })}
        </div>
        <input ref={input} value={typed} onChange={(e) => change(e.target.value, e.timeStamp)} aria-label={m('tyFocus')} placeholder={m('tyStart')} autoComplete="off" autoCorrect="off" autoCapitalize="off" spellCheck={false} disabled={!!result} className="w-full rounded-xl border border-line bg-glass2 px-3 py-2 font-mono text-sm text-ink" />

        {result && (
          <div role="status" className="space-y-2">
            <p className="text-lg font-bold">{m('tyDone')}{result.best ? ` · ${m('tyNew')}` : ''}</p>
            <p className="text-sm"><b>{result.wpm}</b> {m('tyWpm')} · <b>{result.acc}%</b> {m('tyAcc')}</p>
            <div className="flex gap-2">
              <button type="button" onClick={() => reset(round + 1)} className={button}>{m('tyNext')}</button>
              <button type="button" onClick={() => reset(round)} className={button}>{m('tyRetry')}</button>
            </div>
          </div>
        )}
      </section>
    </div>
  )
}