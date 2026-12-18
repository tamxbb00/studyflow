import { useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Reveal from '../components/Reveal'
import ScanCamera from '../components/ScanCamera'
import ScanPages from '../components/ScanPages'
import { useLang } from '../i18n/langContext'
import { useAuth } from '../lib/authContext'
import { addKeywords, isSure, learnWords, rankFolders, type Ranked } from '../lib/autosort'
import { sortWithAi } from '../lib/sortAi'
import { ocrBlobs } from '../lib/ocr'
import { buildPdf, detectCorners, enhance, warp, type Mode, type Pt } from '../lib/scan'
import { autoPage, breathe, canvasToPage, loadPhoto, MAX_PAGES, type Page } from '../lib/scanPages'
import { useScanText } from '../lib/scanText'
import { notify } from '../lib/toast'
import { MAX_BYTES, uploadNote } from '../lib/useNotes'
import { useFolders } from '../lib/useFolders'
import PasteButton from '../components/PasteButton'

type Choice = 'few' | 'many'
type Prepared = { file: File; text: string; ranked: Ranked[]; sure: boolean; choice: string }

const button = 'btn rounded-xl border border-line bg-glass2 px-4 py-2 text-sm font-semibold text-ink disabled:opacity-50'
const card = 'space-y-3 rounded-2xl border border-line bg-glass p-5 backdrop-blur-md'
const MODES: Mode[] = ['bw', 'gray', 'color']

/* Page scanner. First the student chooses "Few pages" or "Many pages".
   Few pages: one photo at a time, with the corners adjustable, and an "Add page" button.
   Many pages: choose many photos at once, or keep the camera open and scan page after page (each page is added by itself).
   Pages can be deleted and reordered. "Save" joins them into one PDF and files it in a folder. */
export default function Scan() {
  const { t } = useLang()
  const s = useScanText()
  const { user } = useAuth()
  const { folders, setKeywords } = useFolders()
  // Opened from a subject, semester or folder page: the scan is saved straight into that place.
  const [params] = useSearchParams()
  const tSection = params.get('section') ?? ''
  const tSubject = params.get('subject') ?? ''
  const tBack = params.get('back') ?? ''
  const target = /^[\w.~-]{1,60}$/.test(tSection) && /^[\w.~-]{1,160}$/.test(tSubject) ? { section: tSection, subject: tSubject } : null
  const back = tBack.startsWith('/') && !tBack.startsWith('//') && tBack.length < 300 ? tBack : '/subjects'
  const [savedThere, setSavedThere] = useState(false)
  const input = useRef<HTMLInputElement>(null)
  const many = useRef<HTMLInputElement>(null)
  const snap = useRef<HTMLInputElement>(null)
  const box = useRef<HTMLDivElement>(null)
  const queue = useRef<Promise<void>>(Promise.resolve())
  const [choice, setChoice] = useState<Choice | null>(null)
  const [source, setSource] = useState<HTMLCanvasElement | null>(null)
  const [sourceUrl, setSourceUrl] = useState('')
  const [corners, setCorners] = useState<Pt[]>([])
  const [pages, setPages] = useState<Page[]>([])
  const [look, setLook] = useState<Mode>('bw')
  const [camera, setCamera] = useState(false)
  const [pending, setPending] = useState(0)
  const [ocr, setOcr] = useState(true)
  const [name, setName] = useState('')
  const [busy, setBusy] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [prepared, setPrepared] = useState<Prepared | null>(null)

  /* Few pages: one photo, then adjust its corners. */
  async function pick(files: FileList | null) {
    const file = files?.[0]
    if (!file) return
    setMessage(null)
    try {
      const c = await loadPhoto(file)
      const small = document.createElement('canvas')
      const k = Math.min(1, 320 / Math.max(c.width, c.height))
      small.width = Math.round(c.width * k)
      small.height = Math.round(c.height * k)
      const sctx = small.getContext('2d') as CanvasRenderingContext2D
      sctx.drawImage(c, 0, 0, small.width, small.height)
      const found = detectCorners(sctx.getImageData(0, 0, small.width, small.height))
      setCorners(found.map((p) => ({ x: p.x / k, y: p.y / k })))
      setSource(c)
      setSourceUrl(c.toDataURL('image/jpeg', 0.8))
    } catch {
      setMessage(t('scanPhotoFailed'))
      notify('fail', 'photoFailed')
    }
    if (input.current) input.current.value = ''
  }

  function drag(i: number, e: React.PointerEvent<HTMLDivElement>) {
    if (!source || !box.current) return
    const rect = box.current.getBoundingClientRect()
    const x = Math.max(0, Math.min(source.width, ((e.clientX - rect.left) / rect.width) * source.width))
    const y = Math.max(0, Math.min(source.height, ((e.clientY - rect.top) / rect.height) * source.height))
    setCorners((old) => old.map((p, k) => (k === i ? { x, y } : p)))
  }

  async function addAdjustedPage() {
    if (!source) return
    const page = await canvasToPage(enhance(warp(source, corners), look))
    setPages((old) => (old.length < MAX_PAGES ? [...old, page] : old))
    notify('ok', 'pagesAdded', { count: 1 })
    setSource(null)
    setSourceUrl('')
    setPrepared(null)
  }

  /* Many pages, choice 1: many photos at once. Each page is straightened and cleaned automatically. */
  async function addPhotos(files: FileList | null) {
    const list = files ? Array.from(files) : []
    if (many.current) many.current.value = ''
    if (list.length === 0) return
    setMessage(null)
    setPrepared(null)
    const room = Math.max(0, MAX_PAGES - pages.length)
    const take = list.slice(0, room)
    let failed = 0
    let added = 0
    for (let i = 0; i < take.length; i++) {
      setBusy(s('working', { done: i + 1, total: take.length }))
      await breathe()
      try {
        const page = await autoPage(await loadPhoto(take[i]), look)
        setPages((old) => (old.length < MAX_PAGES ? [...old, page] : old))
        added++
      } catch {
        failed++
      }
    }
    setBusy(null)
    if (added > 0) notify('ok', 'pagesAdded', { count: added })
    if (failed > 0) notify('fail', 'photoFailed')
    const notes: string[] = []
    if (list.length > room) notes.push(s('tooMany', { max: MAX_PAGES }))
    if (failed > 0) notes.push(s('failedSome', { count: failed }))
    setMessage(notes.length ? notes.join(' ') : null)
  }

  /* Many pages, choice 2: the camera stays open. Frames are processed one after another in the background. */
  function captured(frame: HTMLCanvasElement) {
    setPrepared(null)
    setPending((n) => n + 1)
    queue.current = queue.current.then(async () => {
      try {
        const page = await autoPage(frame, look)
        setPages((old) => (old.length < MAX_PAGES ? [...old, page] : old))
        notify('ok', 'pagesAdded', { count: 1 })
      } catch {
        setMessage(s('failedSome', { count: 1 }))
        notify('fail', 'photoFailed')
      }
      setPending((n) => n - 1)
    })
  }

  function move(i: number, by: -1 | 1) {
    setPages((old) => {
      const j = i + by
      if (j < 0 || j >= old.length) return old
      const copy = [...old]
      ;[copy[i], copy[j]] = [copy[j], copy[i]]
      return copy
    })
    setPrepared(null)
  }

  function remove(id: number) {
    setPages((old) => old.filter((x) => x.id !== id))
    setPrepared(null)
  }

  /* Save, step 1: read the text (optional), join all pages into one PDF, and suggest a folder. */
  async function prepare() {
    if (pages.length === 0 || (!folders && !target)) return
    setBusy(t('scanBuilding'))
    setMessage(null)
    let text = ''
    if (ocr) {
      try {
        text = await ocrBlobs(pages.map((p) => p.blob), (d, n) => setBusy(t('scanReading', { done: String(d), total: String(n) })))
      } catch {
        setMessage(t('scanOcrFailed'))
        notify('fail', 'ocrFailed')
      }
    }
    setBusy(t('scanBuilding'))
    const jpegs = await Promise.all(pages.map(async (p) => ({ jpeg: new Uint8Array(await p.blob.arrayBuffer()), width: p.width, height: p.height })))
    const stamp = new Date().toISOString().slice(0, 16).replace('T', ' ').replace(':', '.')
    const base = (name.trim() || `Scan ${stamp}`).replace(/\.pdf$/i, '')
    const file = new File([buildPdf(jpegs) as BlobPart], `${base}.pdf`, { type: 'application/pdf' })
    if (target) {
      // Came from a subject page: no folder to choose, the scan goes straight into that subject's notes.
      if (!user) { setBusy(null); return }
      if (file.size > MAX_BYTES) {
        setBusy(null)
        setMessage(t('fileTooBig'))
        notify('fail', 'tooBig')
        return
      }
      setBusy(t('uploading'))
      const problem = await uploadNote(user.id, target.section, target.subject, file, text)
      setBusy(null)
      if (problem) {
        setMessage(problem === 'quota' ? t('quotaFull') : problem === 'size' ? t('fileTooBig') : t('uploadFailed', { message: problem }))
        return
      }
      setPages([])
      setName('')
      setSavedThere(true)
      return
    }
    const list = folders ?? []
    const ranked = rankFolders({ name: base, text }, list)
    // 1. With scanned text, ask the AI (server function /api/sort). It picks a folder only when it is confident (0.5 or more).
    if (text.trim() && list.length > 0) {
      const ai = await sortWithAi({ name: file.name, text }, list.map((f) => f.name))
      if (ai.ok) {
        const hit = ai.sorted ? list.find((f) => f.name === ai.folder) : undefined
        setPrepared({ file, text, ranked, sure: !!hit, choice: hit ? hit.id : '' })
        setBusy(null)
        return
      }
    }
    // 2. No text, or the AI could not answer: keyword match on this device. A folder is chosen only when it is clearly the winner,
    //    otherwise nothing is chosen and the student picks (the list is still sorted best match first).
    const sure = isSure(ranked)
    setPrepared({ file, text, ranked, sure, choice: sure ? ranked[0].id : '' })
    setBusy(null)
  }

  /* Save, step 2: put the PDF in the chosen folder. */
  async function save() {
    if (!prepared || !user) return
    const folder = folders?.find((f) => f.id === prepared.choice)
    if (!folder) return
    if (prepared.file.size > MAX_BYTES) {
      setMessage(t('fileTooBig'))
      notify('fail', 'tooBig')
      return
    }
    setBusy(t('uploading'))
    const problem = await uploadNote(user.id, 'mine', folder.id, prepared.file, prepared.text)
    setBusy(null)
    if (problem) {
      setMessage(problem === 'quota' ? t('quotaFull') : problem === 'size' ? t('fileTooBig') : t('uploadFailed', { message: problem }))
      return
    }
    const learned = learnWords({ name: prepared.file.name, text: prepared.text }, folder)
    if (learned) await setKeywords(folder.id, addKeywords(folder.keywords, learned))
    setMessage(t('savedTo', { name: folder.name }))
    setPages([])
    setPrepared(null)
    setName('')
  }

  const folderName = (id: string) => folders?.find((f) => f.id === id)?.name ?? ''
  const looks = (
    <div className="flex flex-wrap gap-2" role="group" aria-label={t('scanLook')}>
      {MODES.map((m) => (
        <button key={m} type="button" aria-pressed={look === m} onClick={() => setLook(m)} className={`${button} flex items-center gap-1.5 ${look === m ? 'border-ink bg-glass ring-2 ring-green-500' : ''}`}>
          {look === m && <span aria-hidden className="grid h-5 w-5 place-items-center rounded-full bg-green-500 text-xs text-white">✓</span>}
          {t(m === 'bw' ? 'scanBw' : m === 'gray' ? 'scanGray' : 'scanColor')}
        </button>
      ))}
    </div>
  )

  return (
    <div className="mx-auto max-w-2xl space-y-5 pt-4">
      <Link to={target ? back : '/subjects'} className="backlink text-sm text-mute hover:text-ink">← {target ? s('backToNotes') : t('backToSubjects')}</Link>
      <Reveal type="fade-down">
        <h1 className="text-3xl font-bold">{t('scanTitle')}</h1>
        <p className="mt-1 text-mute">{t('scanHint')}</p>
      </Reveal>

      {!target && folders && folders.length === 0 && <p className="text-sm text-mute">{t('smartNeedFolder')}</p>}
      {target && !savedThere && <p className="text-sm text-mute">{s('targetHint')}</p>}
      {savedThere && (
        <section className={card}>
          <p className="font-semibold">{s('savedThere')}</p>
          <Link to={back} className={`${button} inline-block`}>← {s('backToNotes')}</Link>
        </section>
      )}
      {message && <p className="text-sm text-mute">{message}</p>}
      {busy && <p className="text-sm text-mute" role="status">{busy}</p>}

      {/* First question: few pages or many pages. */}
      {!choice && pages.length === 0 && !source && (
        <section className={card}>
          <h2 className="text-lg font-bold">{s('howMany')}</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            <button type="button" onClick={() => setChoice('few')} className="btn rounded-2xl border border-line bg-glass2 p-4 text-left text-ink">
              <span className="block text-lg font-bold">{s('few')}</span>
              <span className="mt-1 block text-sm text-mute">{s('fewHint')}</span>
            </button>
            <button type="button" onClick={() => setChoice('many')} className="btn rounded-2xl border border-line bg-glass2 p-4 text-left text-ink">
              <span className="block text-lg font-bold">{s('many')}</span>
              <span className="mt-1 block text-sm text-mute">{s('manyHint')}</span>
            </button>
          </div>
        </section>
      )}

      {/* Few pages: take or choose one photo, adjust, use. */}
      {choice === 'few' && !source && (
        <section className={card}>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" disabled={pages.length >= MAX_PAGES || busy !== null} onClick={() => input.current?.click()} className={button}>
              {pages.length === 0 ? t('scanTake') : s('addPage')}
            </button>
            <PasteButton accept="image/*" disabled={pages.length >= MAX_PAGES || busy !== null} onFiles={(f) => void pick(f)} />
            {pages.length === 0 && (
              <button type="button" onClick={() => setChoice(null)} className="text-sm text-mute underline hover:text-ink">{s('change')}</button>
            )}
          </div>
          <input ref={input} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => void pick(e.target.files)} />
          <p className="text-xs text-mute">{t('scanTips')}</p>
        </section>
      )}

      {/* Many pages: many photos at once, or the camera kept open. */}
      {choice === 'many' && (
        <section className={card}>
          <p className="text-sm text-mute">{s('manyHint')}</p>
          {looks}
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" disabled={pages.length >= MAX_PAGES || busy !== null} onClick={() => many.current?.click()} className={button}>
              {s('choosePhotos')}
            </button>
            <button type="button" disabled={pages.length >= MAX_PAGES || busy !== null} onClick={() => setCamera(true)} className={button}>
              {s('camera')}
            </button>
            <button type="button" disabled={pages.length >= MAX_PAGES || busy !== null} onClick={() => snap.current?.click()} className={button}>
              {s('phoneCamera')}
            </button>
            <PasteButton accept="image/*" disabled={pages.length >= MAX_PAGES || busy !== null} onFiles={(f) => void addPhotos(f)} />
            {pages.length === 0 && (
              <button type="button" onClick={() => setChoice(null)} className="text-sm text-mute underline hover:text-ink">{s('change')}</button>
            )}
          </div>
          <input ref={many} type="file" accept="image/*" multiple className="hidden" onChange={(e) => void addPhotos(e.target.files)} />
          <input ref={snap} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => { void addPhotos(e.target.files); e.target.value = '' }} />
          <p className="text-xs text-mute">{t('scanTips')}</p>
        </section>
      )}

      {camera && (
        <ScanCamera
          pages={pages}
          pending={pending}
          onCapture={captured}
          onClose={() => {
            setCamera(false)
          }}
        />
      )}

      {source && (
        <section className={card}>
          <p className="text-sm text-mute">{t('scanAdjust')}</p>
          <div ref={box} className="relative touch-none select-none" style={{ aspectRatio: `${source.width} / ${source.height}` }}>
            <img src={sourceUrl} alt="" className="absolute inset-0 h-full w-full rounded-xl" draggable={false} />
            <svg viewBox={`0 0 ${source.width} ${source.height}`} className="pointer-events-none absolute inset-0 h-full w-full">
              <polygon points={corners.map((p) => `${p.x},${p.y}`).join(' ')} fill="rgba(80,140,255,0.18)" stroke="#5a8cff" strokeWidth={Math.max(2, source.width / 300)} />
            </svg>
            {corners.map((p, i) => (
              <div
                key={i}
                role="slider"
                aria-label={`${t('scanCorner')} ${i + 1}`}
                aria-valuenow={Math.round(p.x)}
                tabIndex={0}
                onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
                onPointerMove={(e) => {
                  if (e.currentTarget.hasPointerCapture(e.pointerId)) drag(i, e)
                }}
                className="absolute h-11 w-11 -translate-x-1/2 -translate-y-1/2 cursor-grab rounded-full border-2 border-white bg-blue-500/80"
                style={{ left: `${(p.x / source.width) * 100}%`, top: `${(p.y / source.height) * 100}%` }}
              />
            ))}
          </div>
          {looks}
          <div className="flex gap-2">
            <button type="button" onClick={() => void addAdjustedPage()} className={button}>{t('scanUsePage')}</button>
            <button type="button" onClick={() => setSource(null)} className={button}>{t('scanCancel')}</button>
          </div>
        </section>
      )}

      {pages.length > 0 && !source && (
        <section className={card}>
          <h2 className="text-lg font-bold">{t('scanPages', { count: String(pages.length) })}</h2>
          <p className="text-xs text-mute">{s('reorderHint')}</p>
          <ScanPages pages={pages} onMove={move} onDelete={remove} />

          {!prepared ? (
            <>
              <input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} placeholder={t('scanNamePlaceholder')} aria-label={t('scanNamePlaceholder')} className="w-full rounded-xl border border-line bg-glass2 px-3 py-2 text-sm text-ink outline-none focus:border-ink" />
              <label className="flex items-start gap-2 text-sm">
                <input type="checkbox" checked={ocr} onChange={(e) => setOcr(e.target.checked)} className="mt-1 h-4 w-4" />
                <span>
                  {t('scanOcr')}
                  <span className="block text-xs text-mute">{t('scanOcrNote')}</span>
                  {pages.length > 15 && <span className="block text-xs text-mute">{s('slowOcr')}</span>}
                </span>
              </label>
              <button type="button" disabled={busy !== null || pending > 0 || (!target && (!folders || folders.length === 0))} onClick={() => void prepare()} className={button}>
                {s('save')}
              </button>
            </>
          ) : (
            <div className="space-y-2">
              <p className="text-sm font-semibold">{prepared.file.name}</p>
              <p className="text-sm text-mute">
                {prepared.sure ? t('looksLike', { name: folderName(prepared.choice) }) : prepared.ranked[0] && prepared.ranked[0].score > 0 ? t('notSureTop', { name: prepared.ranked[0].name }) : t('noMatch')}
              </p>
              <div className="flex flex-wrap gap-2">
                <select
                  value={prepared.choice}
                  onChange={(e) => setPrepared({ ...prepared, choice: e.target.value })}
                  aria-label={t('whichFolder')}
                  className="min-w-0 flex-1 rounded-xl border border-line bg-glass2 px-3 py-2 text-sm text-ink"
                >
                  <option value="">{t('whichFolder')}</option>
                  {prepared.ranked.map((r) => (
                    <option key={r.id} value={r.id}>{r.name}</option>
                  ))}
                </select>
                <button type="button" disabled={!prepared.choice || busy !== null} onClick={() => void save()} className={button}>
                  {prepared.sure ? t('yesMove') : t('saveHere')}
                </button>
              </div>
            </div>
          )}
        </section>
      )}
    </div>
  )
}