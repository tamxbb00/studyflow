import { useRef, useState, type ChangeEvent } from 'react'
import { useLang } from '../i18n/langContext'
import { supabase } from '../lib/supabase'
import { shrink } from '../lib/shrink'
import { daysUntil } from '../lib/dates'
import { examsOf, mergeExams, type Exam } from '../lib/exams'
import PasteButton from './PasteButton'

const button = 'btn rounded-xl border border-line bg-glass2 px-4 py-2 text-sm font-semibold text-ink disabled:opacity-50'
const field = 'w-full rounded-xl border border-line bg-glass2 px-3 py-2 text-sm text-ink outline-none focus:border-ink'
type Row = Exam & { on: boolean }

/* Reads a photo of the exam timetable. The student checks the list before anything is saved. */
export default function TimetableImport({
  answers,
  save,
}: {
  answers: Record<string, unknown>
  save: (patch: Record<string, unknown>) => Promise<string | null>
}) {
  const { lang } = useLang()
  const tx = (en: string, ta: string) => (lang === 'ta' ? ta : en)
  const camera = useRef<HTMLInputElement>(null)
  const upload = useRef<HTMLInputElement>(null)
  const [rows, setRows] = useState<Row[]>([])
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)
  const saved = examsOf(answers)

  async function read(file: File): Promise<{ exams?: Exam[]; problem?: string }> {
    const failed = tx('Could not read the photo now. Try again later, or type the exam below.', 'இப்போது படத்தைப் படிக்க முடியவில்லை. பிறகு முயற்சிக்கவும், அல்லது கீழே தட்டச்சு செய்யவும்.')
    let image: string
    try {
      image = await shrink(file, 2000)
    } catch {
      return { problem: tx('This photo could not be opened. Use a JPG or PNG.', 'இந்தப் படத்தைத் திறக்க முடியவில்லை. JPG அல்லது PNG பயன்படுத்தவும்.') }
    }
    const token = (await supabase?.auth.getSession())?.data.session?.access_token
    if (!token) return { problem: tx('Please sign in again.', 'மீண்டும் உள்நுழையவும்.') }
    try {
      const r = await fetch('/api/read', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ image, mode: 'timetable' }),
      })
      if (r.status === 429) return { problem: tx('You have used today’s photo limit.', 'இன்றைய பட வரம்பு முடிந்தது.') }
      if (!r.ok) return { problem: failed }
      const { exams } = (await r.json()) as { exams?: Exam[] }
      return exams ? { exams } : { problem: failed }
    } catch {
      return { problem: failed }
    }
  }

  async function pick(e: ChangeEvent<HTMLInputElement>) {
    const list = e.target.files
    e.target.value = ''
    await pickFiles(list)
  }

  async function pickFiles(list: FileList | null) {
    const file = list?.[0]
    if (!file) return
    setBusy(true)
    setRows([])
    setMessage(tx('Reading the timetable...', 'அட்டவணை படிக்கப்படுகிறது...'))
    const { exams, problem } = await read(file)
    const coming = (exams ?? []).filter((x) => (daysUntil(x.date) ?? -1) >= 0)
    setRows(coming.map((x) => ({ ...x, on: true })))
    setMessage(
      problem ??
        (coming.length
          ? tx('Check every subject and date with your timetable. Untick the ones that are not yours.', 'ஒவ்வொரு பாடமும் தேதியும் சரியா எனப் பாருங்கள். உங்களுடையது அல்லாதவற்றின் குறியை நீக்கவும்.')
          : tx('No coming exam dates were found. Take a clearer, closer photo.', 'வரவிருக்கும் தேர்வுத் தேதிகள் எதுவும் தெரியவில்லை. அருகில் தெளிவாகப் படம் எடுக்கவும்.')),
    )
    setBusy(false)
  }

  const change = (i: number, patch: Partial<Row>) => setRows((list) => list.map((r, k) => (k === i ? { ...r, ...patch } : r)))

  async function addChosen() {
    setBusy(true)
    const problem = await save({ exams: mergeExams(saved, rows.filter((r) => r.on)) })
    setBusy(false)
    if (problem) setMessage(problem)
    else {
      setRows([])
      setMessage(tx('Exams saved. The countdown now follows the nearest one.', 'தேர்வுகள் சேமிக்கப்பட்டன. அருகிலுள்ள தேர்வுக்கு நாள் எண்ணிக்கை காட்டப்படும்.'))
    }
  }

  return (
    <section className="space-y-3 rounded-2xl border border-line bg-glass p-5 backdrop-blur-md">
      <h2 className="text-lg font-bold">{tx('Exam timetable photo', 'தேர்வு அட்டவணை படம்')}</h2>
      <p className="text-xs text-mute">{tx('The photo is sent to an AI service to read it and is not saved. Cover your name and register number. For a PDF timetable, take a screenshot first.', 'படத்தைப் படிக்க அது AI சேவைக்கு அனுப்பப்படும்; சேமிக்கப்படாது. பெயர், பதிவெண்ணை மறைக்கவும். PDF அட்டவணை எனில் முதலில் ஸ்கிரீன்ஷாட் எடுக்கவும்.')}</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={busy} onClick={() => camera.current?.click()} className={button}>📷 {tx('Take photo', 'படம் எடு')}</button>
        <button type="button" disabled={busy} onClick={() => upload.current?.click()} className={button}>⬆ {tx('Upload photo', 'படம் பதிவேற்று')}</button>
        <PasteButton accept="image/*" disabled={busy} onFiles={(f) => void pickFiles(f)} />
      </div>
      <input ref={camera} type="file" accept="image/*" capture="environment" hidden onChange={(e) => void pick(e)} />
      <input ref={upload} type="file" accept="image/*" hidden onChange={(e) => void pick(e)} />
      {message && <p role="status" className="text-sm">{message}</p>}

      {rows.length > 0 && (
        <div className="space-y-2">
          {rows.map((r, i) => (
            <div key={i} className="flex items-start gap-2 rounded-xl border border-line p-2">
              <input type="checkbox" checked={r.on} onChange={(e) => change(i, { on: e.target.checked })} aria-label={r.name} className="mt-3" />
              <div className="min-w-0 flex-1 space-y-1">
                <input value={r.name} maxLength={80} onChange={(e) => change(i, { name: e.target.value })} aria-label={tx('Subject', 'பாடம்')} className={field} />
                <input type="date" value={r.date} onChange={(e) => change(i, { date: e.target.value })} aria-label={tx('Date', 'தேதி')} className={field} />
              </div>
            </div>
          ))}
          <button type="button" disabled={busy || !rows.some((r) => r.on)} onClick={() => void addChosen()} className={button}>{tx('Save these exams', 'இந்தத் தேர்வுகளைச் சேமி')}</button>
        </div>
      )}

      {saved.length > 0 && (
        <div className="space-y-1">
          <h3 className="text-sm font-semibold text-mute">{tx('Saved exams', 'சேமித்த தேர்வுகள்')}</h3>
          <ul className="space-y-1">
            {saved.map((x) => (
              <li key={x.date + x.name} className="flex items-center justify-between gap-2 text-sm">
                <span className="min-w-0 break-words">{x.date.split('-').reverse().join('-')} · {x.name}</span>
                <button type="button" onClick={() => void save({ exams: saved.filter((y) => y !== x) })} className="btn rounded-lg border border-line px-2 py-1 text-xs text-ink">{tx('Remove', 'நீக்கு')}</button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  )
}