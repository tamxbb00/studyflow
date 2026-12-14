import { useState } from 'react'
import { Link } from 'react-router-dom'
import Reveal from '../components/Reveal'
import { useM } from '../i18n/more'
import { EXERCISES, runExercise, type RunResult } from '../data/workouts'
import { readJson, writeJson } from '../lib/localStat'

const box = 'space-y-3 rounded-2xl border border-line bg-glass p-5 backdrop-blur-md'
const button = 'btn rounded-xl border border-line bg-glass2 px-4 py-2 text-sm font-semibold disabled:opacity-50'
const SOLVED_KEY = 'studyflow-coding-solved'
const codeKey = (id: string) => `studyflow-coding-${id}`

/* Coding workouts: small JavaScript problems checked by tests that run in the browser. */
export default function Coding() {
  const m = useM()
  const [id, setId] = useState(EXERCISES[0].id)
  const ex = EXERCISES.find((e) => e.id === id) ?? EXERCISES[0]
  const [code, setCode] = useState(() => readJson<string>(codeKey(EXERCISES[0].id), EXERCISES[0].starter))
  const [solved, setSolved] = useState<string[]>(() => readJson<string[]>(SOLVED_KEY, []))
  const [result, setResult] = useState<RunResult | null>(null)
  const [busy, setBusy] = useState(false)

  function pick(nextId: string) {
    const e = EXERCISES.find((x) => x.id === nextId) ?? EXERCISES[0]
    setId(nextId)
    setCode(readJson<string>(codeKey(nextId), e.starter))
    setResult(null)
  }

  function edit(v: string) {
    setCode(v)
    writeJson(codeKey(id), v)
  }

  async function run() {
    setBusy(true)
    const r = await runExercise(code, ex)
    setBusy(false)
    setResult(r)
    if (r.ok && !solved.includes(id)) {
      const next = [...solved, id]
      setSolved(next)
      writeJson(SOLVED_KEY, next)
    }
  }

  function onKey(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key !== 'Tab') return
    e.preventDefault() // a Tab key types two spaces; press Esc then Tab to leave the box
    const t = e.currentTarget
    const s = t.selectionStart
    edit(`${code.slice(0, s)}  ${code.slice(t.selectionEnd)}`)
    requestAnimationFrame(() => t.setSelectionRange(s + 2, s + 2))
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5 pt-4">
      <Link to="/dashboard" className="backlink text-sm text-mute hover:text-ink">{m('vBack')}</Link>
      <Reveal type="fade-down">
        <h1 className="text-3xl font-bold">{m('coTitle')}</h1>
        <p className="mt-1 text-mute">{m('coSub')}</p>
        <p className="mt-1 text-xs text-mute">{m('coCount', { n: solved.length, total: EXERCISES.length })}</p>
      </Reveal>

      <section className={box}>
        <div className="flex flex-wrap gap-2">
          {EXERCISES.map((e, i) => (
            <button key={e.id} type="button" onClick={() => pick(e.id)} aria-pressed={e.id === id} aria-label={e.title} title={e.title} className={`${button} ${e.id === id ? 'border-ink' : ''}`}>
              {i + 1}{solved.includes(e.id) ? ' ✓' : ''}
            </button>
          ))}
        </div>
        <h2 className="text-lg font-bold">{ex.title}{solved.includes(id) ? ` · ${m('coSolved')}` : ''}</h2>
        <p className="text-sm"><b>{m('coTask')}:</b> {ex.task}</p>
        <textarea value={code} onChange={(e) => edit(e.target.value)} onKeyDown={onKey} aria-label={ex.title} spellCheck={false} autoCapitalize="off" autoCorrect="off" rows={9} className="w-full rounded-xl border border-line bg-glass2 p-3 font-mono text-sm text-ink" />
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => void run()} disabled={busy} className={button}>{busy ? m('coRunning') : m('coRun')}</button>
          <button type="button" onClick={() => { edit(ex.starter); setResult(null) }} className={button}>{m('coReset')}</button>
        </div>
        {result && (
          <div role="status" className="space-y-1 text-sm">
            <p className={`font-semibold ${result.ok ? 'text-green-400' : ''}`}>{result.ok ? m('coAll') : m('coPassed', { pass: result.pass, total: result.total })}</p>
            {result.message && !result.ok && <p className="break-words font-mono text-xs text-mute">{result.message}</p>}
          </div>
        )}
        <p className="text-xs text-mute">{m('coNote')}</p>
      </section>
    </div>
  )
}