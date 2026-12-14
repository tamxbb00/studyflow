import { useState } from 'react'
import { Link, Navigate, useParams } from 'react-router-dom'
import Reveal from '../components/Reveal'
import { useLang } from '../i18n/langContext'
import { askAi } from '../lib/askAi'
import { useAuth } from '../lib/authContext'
import { useDraft } from '../lib/draft'
import { downloadPdf, recordPdf, type Block } from '../lib/textPdf'
import { uploadNote } from '../lib/useNotes'

const field = 'w-full rounded-xl border border-line bg-glass2 px-3 py-2 text-sm text-ink outline-none focus:border-ink'
const card = 'space-y-3 rounded-2xl border border-line bg-glass p-5 backdrop-blur-md'
const button = 'btn rounded-xl border border-line bg-glass2 px-4 py-2 text-sm font-semibold text-ink disabled:opacity-50'

type Experiment = { id: string; no: string; date: string; title: string; aim: string; algorithm: string; program: string; output: string; result: string }
type Record_ = { labName: string; studentName: string; regNo: string; experiments: Experiment[] }

const blank = (n: number): Experiment => ({ id: `${Date.now()}-${n}`, no: String(n), date: '', title: '', aim: '', algorithm: '', program: '', output: '', result: '' })
const STANDARD_RESULT = 'Thus the program was executed successfully and the output was verified.'

/* The record in the usual college order: title page, index, then each experiment on a new page. */
function toBlocks(r: Record_): Block[] {
  const date = (d: string) => d.split('-').reverse().join('-')
  const out: Block[] = [
    { kind: 'gap' },
    { kind: 'title', text: r.labName || 'Laboratory Record' },
    { kind: 'gap' },
    { kind: 'text', text: `Name: ${r.studentName}\nRegister number: ${r.regNo}` },
    { kind: 'gap' },
    { kind: 'heading', text: 'INDEX' },
    ...r.experiments.map((e): Block => ({ kind: 'text', text: `${e.no}. ${e.title || '-'}${e.date ? `   (${date(e.date)})` : ''}` })),
  ]
  for (const e of r.experiments) {
    out.push({ kind: 'break' }, { kind: 'text', text: `Ex. No: ${e.no}${e.date ? `          Date: ${date(e.date)}` : ''}` }, { kind: 'title', text: e.title || '-' })
    const parts: [string, string, 'text' | 'code'][] = [
      ['AIM', e.aim, 'text'],
      ['ALGORITHM', e.algorithm, 'text'],
      ['PROGRAM', e.program, 'code'],
      ['OUTPUT', e.output, 'code'],
      ['RESULT', e.result, 'text'],
    ]
    for (const [head, body, kind] of parts) {
      if (body.trim()) out.push({ kind: 'gap' }, { kind: 'heading', text: head }, { kind, text: body.trimEnd() })
    }
  }
  return out
}

/* Writes a lab record: type each experiment, then download it as a PDF or keep it in the semester's lab folder. */
export default function LabRecord() {
  const { section = '', prog = '', sem = '' } = useParams()
  const { user } = useAuth()
  if ((section !== 'anna' && section !== 'bdu') || !/^\d$/.test(sem) || !user) return <Navigate to="/dashboard" replace />
  return <Builder key={`${section}-${prog}-${sem}`} userId={user.id} section={section} prog={prog} sem={sem} />
}

function Builder({ userId, section, prog, sem }: { userId: string; section: string; prog: string; sem: string }) {
  const { lang } = useLang()
  const tx = (en: string, ta: string) => (lang === 'ta' ? ta : en)
  const [record, setRecord, stored] = useDraft<Record_>(`studyflow-lab:${userId}:${section}:${prog}:${sem}`, () => ({ labName: '', studentName: '', regNo: '', experiments: [blank(1)] }))
  const [open, setOpen] = useState<string | null>(() => record.experiments[0]?.id ?? null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  const set = (patch: Partial<Record_>) => setRecord((r) => ({ ...r, ...patch }))
  const edit = (id: string, patch: Partial<Experiment>) => setRecord((r) => ({ ...r, experiments: r.experiments.map((e) => (e.id === id ? { ...e, ...patch } : e)) }))

  function add() {
    const next = blank(record.experiments.length + 1)
    set({ experiments: [...record.experiments, next] })
    setOpen(next.id)
  }

  function remove(e: Experiment) {
    if (!window.confirm(tx(`Delete experiment ${e.no}?`, `பரிசோதனை ${e.no}-ஐ நீக்கவா?`))) return
    set({ experiments: record.experiments.filter((x) => x.id !== e.id) })
  }

  /* Fills only the boxes that are still empty. */
  async function help(e: Experiment) {
    setBusy(true)
    setMessage(null)
    const result = await askAi({
      task: 'ask',
      text: '',
      question: `Write a short aim and algorithm for this college lab experiment: "${e.title.slice(0, 200)}". Reply exactly as: AIM: <one or two sentences> ALGORITHM: <numbered steps>. Keep the words AIM and ALGORITHM in English. No program code.`,
      lang,
    })
    setBusy(false)
    if (!result.ok) return
    const [first, second] = result.answer.replace(/\*/g, '').split(/ALGORITHM\s*:/i)
    const aim = second === undefined ? '' : first.replace(/^[\s\S]*?AIM\s*:/i, '').trim()
    const algorithm = (second ?? first).trim()
    setRecord((r) => ({ ...r, experiments: r.experiments.map((x) => (x.id === e.id ? { ...x, aim: x.aim.trim() ? x.aim : aim, algorithm: x.algorithm.trim() ? x.algorithm : algorithm } : x)) }))
    setMessage(tx('AI can be wrong. Read the aim and algorithm, and match them with your lab manual.', 'AI தவறாக இருக்கலாம். உங்கள் ஆய்வகக் கையேட்டுடன் ஒப்பிட்டுப் பாருங்கள்.'))
  }

  const fileName = () => `${record.labName.replace(/[^\p{L}\p{M}\p{N} _-]/gu, '').trim().slice(0, 60) || `Lab record sem ${sem}`}.pdf`

  function download() {
    downloadPdf(recordPdf(toBlocks(record)), fileName())
  }

  async function keep() {
    setBusy(true)
    setMessage(null)
    const name = fileName()
    const file = new File([recordPdf(toBlocks(record)) as BlobPart], name, { type: 'application/pdf' })
    const words = record.experiments.map((e) => [e.title, e.aim, e.algorithm, e.program, e.output].join('\n')).join('\n\n')
    const problem = await uploadNote(userId, section, `${prog}~lab-${sem}`, file, words.slice(0, 100_000))
    setBusy(false)
    setMessage(
      problem === null
        ? tx('Saved in your lab records folder.', 'உங்கள் ஆய்வகப் பதிவுக் கோப்புறையில் சேமிக்கப்பட்டது.')
        : problem === 'size'
          ? tx('The PDF is over 10 MB. Split the record into two parts.', 'PDF 10 MB-ஐ விடப் பெரியது. இரண்டு பகுதிகளாகப் பிரிக்கவும்.')
          : problem === 'quota'
            ? tx('Your storage is full.', 'உங்கள் சேமிப்பிடம் நிரம்பிவிட்டது.')
            : tx('Could not save: ', 'சேமிக்க முடியவில்லை: ') + problem,
    )
  }

  const area = (e: Experiment, key: 'aim' | 'algorithm' | 'program' | 'output' | 'result', label: string, rows: number) => (
    <label className="block space-y-1">
      <span className="text-sm font-semibold">{label}</span>
      <textarea
        value={e[key]}
        rows={rows}
        maxLength={key === 'program' || key === 'output' ? 20000 : 4000}
        spellCheck={key !== 'program' && key !== 'output'}
        onChange={(ev) => edit(e.id, { [key]: ev.target.value })}
        className={`${field} ${key === 'program' || key === 'output' ? 'font-mono' : ''}`}
      />
    </label>
  )

  return (
    <div className="mx-auto max-w-2xl space-y-5 pt-4">
      <Link to={`/folder/${section}/${prog}/lab/${sem}`} className="backlink text-sm text-mute hover:text-ink">← {tx('Lab records folder', 'ஆய்வகப் பதிவுக் கோப்புறை')}</Link>
      <Reveal type="fade-down">
        <h1 className="text-2xl font-bold">{tx('Lab record builder', 'ஆய்வகப் பதிவு உருவாக்கி')}</h1>
        <p className="mt-1 text-sm text-mute">{tx('Your typing is kept on this device only, until you download or save the PDF.', 'நீங்கள் தட்டச்சு செய்வது PDF பதிவிறக்கும் அல்லது சேமிக்கும் வரை இந்தச் சாதனத்தில் மட்டுமே இருக்கும்.')}</p>
        {!stored && <p className="mt-1 text-sm text-red-400">{tx('This browser cannot keep your typing. Download the PDF before leaving.', 'இந்த உலாவியால் சேமிக்க முடியவில்லை. வெளியேறும் முன் PDF பதிவிறக்கவும்.')}</p>}
      </Reveal>

      <section className={card}>
        <input value={record.labName} maxLength={100} onChange={(e) => set({ labName: e.target.value })} placeholder={tx('Lab code and name', 'ஆய்வகக் குறியீடு மற்றும் பெயர்')} aria-label={tx('Lab code and name', 'ஆய்வகக் குறியீடு மற்றும் பெயர்')} className={field} />
        <div className="grid gap-2 sm:grid-cols-2">
          <input value={record.studentName} maxLength={60} onChange={(e) => set({ studentName: e.target.value })} placeholder={tx('Your name', 'உங்கள் பெயர்')} aria-label={tx('Your name', 'உங்கள் பெயர்')} className={field} />
          <input value={record.regNo} maxLength={30} onChange={(e) => set({ regNo: e.target.value })} placeholder={tx('Register number', 'பதிவெண்')} aria-label={tx('Register number', 'பதிவெண்')} className={field} />
        </div>
      </section>

      {record.experiments.map((e) => (
        <section key={e.id} className={card}>
          <button type="button" aria-expanded={open === e.id} onClick={() => setOpen(open === e.id ? null : e.id)} className="flex w-full items-center justify-between gap-2 text-left">
            <span className="min-w-0 truncate font-bold">{tx('Ex', 'பரி.')} {e.no}. {e.title || tx('(no title)', '(தலைப்பு இல்லை)')}</span>
            <span aria-hidden="true">{open === e.id ? '▲' : '▼'}</span>
          </button>
          {open === e.id && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 gap-2">
                <label className="space-y-1"><span className="text-xs text-mute">{tx('Exercise no.', 'பரிசோதனை எண்')}</span><input value={e.no} maxLength={6} onChange={(ev) => edit(e.id, { no: ev.target.value })} className={field} /></label>
                <label className="space-y-1"><span className="text-xs text-mute">{tx('Date', 'தேதி')}</span><input type="date" value={e.date} onChange={(ev) => edit(e.id, { date: ev.target.value })} className={field} /></label>
              </div>
              <input value={e.title} maxLength={200} onChange={(ev) => edit(e.id, { title: ev.target.value })} placeholder={tx('Title of the experiment', 'பரிசோதனையின் தலைப்பு')} aria-label={tx('Title of the experiment', 'பரிசோதனையின் தலைப்பு')} className={field} />
              <button type="button" disabled={busy || !e.title.trim() || (e.aim.trim() !== '' && e.algorithm.trim() !== '')} onClick={() => void help(e)} className={button}>✨ {tx('AI: write aim and algorithm', 'AI: நோக்கம், படிமுறை எழுது')}</button>
              {area(e, 'aim', tx('Aim', 'நோக்கம்'), 2)}
              {area(e, 'algorithm', tx('Algorithm', 'படிமுறை'), 5)}
              {area(e, 'program', tx('Program', 'நிரல்'), 10)}
              {area(e, 'output', tx('Output', 'வெளியீடு'), 4)}
              {area(e, 'result', tx('Result', 'முடிவு'), 2)}
              <div className="flex flex-wrap gap-2">
                {!e.result.trim() && <button type="button" onClick={() => edit(e.id, { result: STANDARD_RESULT })} className={button}>{tx('Use the usual result line', 'வழக்கமான முடிவு வரியைப் பயன்படுத்து')}</button>}
                {record.experiments.length > 1 && <button type="button" onClick={() => remove(e)} className={button}>{tx('Delete experiment', 'பரிசோதனையை நீக்கு')}</button>}
              </div>
            </div>
          )}
        </section>
      ))}

      <button type="button" disabled={record.experiments.length >= 30} onClick={add} className={button}>＋ {tx('Add experiment', 'பரிசோதனை சேர்')}</button>

      {message && <p role="status" className="text-sm">{message}</p>}
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={busy} onClick={download} className={button}>⬇ {tx('Download PDF', 'PDF பதிவிறக்கு')}</button>
        <button type="button" disabled={busy} onClick={() => void keep()} className={button}>{tx('Save to lab folder', 'ஆய்வகக் கோப்புறையில் சேமி')}</button>
      </div>
    </div>
  )
}