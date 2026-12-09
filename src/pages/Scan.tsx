import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import Reveal from '../components/Reveal'
import { useLang } from '../i18n/langContext'
import { useAuth } from '../lib/authContext'
import { addKeywords, isSure, learnWords, rankFolders, type Ranked } from '../lib/autosort'
import { ocrPages } from '../lib/ocr'
import { buildPdf, detectCorners, enhance, warp, type Mode, type Pt } from '../lib/scan'
import { MAX_BYTES, uploadNote } from '../lib/useNotes'
import { useFolders } from '../lib/useFolders'

type Page = { id: number; canvas: HTMLCanvasElement; url: string }
type Prepared = { file: File; text: string; ranked: Ranked[]; sure: boolean; choice: string }

const button = 'btn rounded-xl border border-line bg-glass2 px-4 py-2 text-sm font-semibold text-ink disabled:opacity-50'
const card = 'space-y-3 rounded-2xl border border-line bg-glass p-5 backdrop-blur-md'
const MODES: Mode[] = ['bw', 'gray', 'color']

/* Loads a photo, respecting its rotation, at most 1800 pixels on the long side. */
async function loadPhoto(file: File): Promise<HTMLCanvasElement> {
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' })
  const scale = Math.min(1, 1800 / Math.max(bmp.width, bmp.height))
  const c = document.createElement('canvas')
  c.width = Math.round(bmp.width * scale)
  c.height = Math.round(bmp.height * scale)
  c.getContext('2d')?.drawImage(bmp, 0, 0, c.width, c.height)
  bmp.close()
  return c
}

/* Page scanner: photo of a page on a table, edges found, straightened, cleaned, saved as one PDF in a folder. */
export default function Scan() {
  const { t } = useLang()
  const { user } = useAuth()
  const { folders, setKeywords } = useFolders()
  const input = useRef<HTMLInputElement>(null)
  const box = useRef<HTMLDivElement>(null)
  const [source, setSource] = useState<HTMLCanvasElement | null>(null)
  const [sourceUrl, setSourceUrl] = useState('')
  const [corners, setCorners] = useState<Pt[]>([])
  const [pages, setPages] = useState<Page[]>([])
  const [mode, setMode] = useState<Mode>('bw')
  const [ocr, setOcr] = useState(true)
  const [name, setName] = useState('')
  const [busy, setBusy] = useState<string | null>(null)
  const [message, setMessage] = useState<string | null>(null)
  const [prepared, setPrepared] = useState<Prepared | null>(null)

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

  function usePage() {
    if (!source) return
    const out = enhance(warp(source, corners), mode)
    setPages((old) => [...old, { id: Date.now(), canvas: out, url: out.toDataURL('image/jpeg', 0.5) }])
    setSource(null)
    setSourceUrl('')
    setPrepared(null)
  }

  async function prepare() {
    if (pages.length === 0 || !folders) return
    setBusy(t('scanBuilding'))
    setMessage(null)
    let text = ''
    if (ocr) {
      try {
        text = await ocrPages(pages.map((p) => p.canvas), (d, n) => setBusy(t('scanReading', { done: String(d), total: String(n) })))
      } catch {
        setMessage(t('scanOcrFailed'))
      }
    }
    const jpegs = await Promise.all(
      pages.map(
        (p) =>
          new Promise<{ jpeg: Uint8Array; width: number; height: number }>((resolve) => {
            p.canvas.toBlob(
              async (b) => resolve({ jpeg: new Uint8Array(await (b as Blob).arrayBuffer()), width: p.canvas.width, height: p.canvas.height }),
              'image/jpeg',
              0.72,
            )
          }),
      ),
    )
    const stamp = new Date().toISOString().slice(0, 16).replace('T', ' ').replace(':', '.')
    const base = (name.trim() || `Scan ${stamp}`).replace(/\.pdf$/i, '')
    const file = new File([buildPdf(jpegs) as BlobPart], `${base}.pdf`, { type: 'application/pdf' })
    const ranked = rankFolders({ name: base, text }, folders)
    setPrepared({ file, text, ranked, sure: isSure(ranked), choice: ranked[0] && ranked[0].score > 0 ? ranked[0].id : '' })
    setBusy(null)
  }

  async function save() {
    if (!prepared || !user) return
    const folder = folders?.find((f) => f.id === prepared.choice)
    if (!folder) return
    if (prepared.file.size > MAX_BYTES) {
      setMessage(t('fileTooBig'))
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

  return (
    <div className="mx-auto max-w-2xl space-y-5 pt-4">
      <Link to="/subjects" className="text-sm text-mute hover:text-ink">← {t('backToSubjects')}</Link>
      <Reveal type="fade-down">
        <h1 className="text-3xl font-bold">{t('scanTitle')}</h1>
        <p className="mt-1 text-mute">{t('scanHint')}</p>
      </Reveal>

      {folders && folders.length === 0 && <p className="text-sm text-mute">{t('smartNeedFolder')}</p>}
      {message && <p className="text-sm text-mute">{message}</p>}
      {busy && <p className="text-sm text-mute">{busy}</p>}

      {!source && (
        <section className={card}>
          <button type="button" onClick={() => input.current?.click()} className={button}>
            {pages.length === 0 ? t('scanTake') : t('scanAnother')}
          </button>
          <input ref={input} type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => void pick(e.target.files)} />
          <p className="text-xs text-mute">{t('scanTips')}</p>
        </section>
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
                className="absolute h-8 w-8 -translate-x-1/2 -translate-y-1/2 cursor-grab rounded-full border-2 border-white bg-blue-500/80"
                style={{ left: `${(p.x / source.width) * 100}%`, top: `${(p.y / source.height) * 100}%` }}
              />
            ))}
          </div>
          <div className="flex flex-wrap gap-2" role="group" aria-label={t('scanLook')}>
            {MODES.map((m) => (
              <button key={m} type="button" aria-pressed={mode === m} onClick={() => setMode(m)} className={`${button} ${mode === m ? 'border-ink' : ''}`}>
                {t(m === 'bw' ? 'scanBw' : m === 'gray' ? 'scanGray' : 'scanColor')}
              </button>
            ))}
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={usePage} className={button}>{t('scanUsePage')}</button>
            <button type="button" onClick={() => setSource(null)} className={button}>{t('scanCancel')}</button>
          </div>
        </section>
      )}

      {pages.length > 0 && !source && (
        <section className={card}>
          <h2 className="text-lg font-bold">{t('scanPages', { count: String(pages.length) })}</h2>
          <div className="flex flex-wrap gap-2">
            {pages.map((p, i) => (
              <div key={p.id} className="relative w-24">
                <img src={p.url} alt={`${t('scanPage')} ${i + 1}`} className="w-24 rounded-lg border border-line" />
                <button
                  type="button"
                  onClick={() => {
                    setPages((old) => old.filter((x) => x.id !== p.id))
                    setPrepared(null)
                  }}
                  aria-label={t('deleteFile')}
                  className="absolute right-1 top-1 rounded-full bg-black/70 px-2 text-xs text-white"
                >
                  ✕
                </button>
              </div>
            ))}
          </div>

          {!prepared ? (
            <>
              <input value={name} onChange={(e) => setName(e.target.value)} maxLength={80} placeholder={t('scanNamePlaceholder')} aria-label={t('scanNamePlaceholder')} className="w-full rounded-xl border border-line bg-glass2 px-3 py-2 text-sm text-ink outline-none focus:border-ink" />
              <label className="flex items-start gap-2 text-sm">
                <input type="checkbox" checked={ocr} onChange={(e) => setOcr(e.target.checked)} className="mt-1 h-4 w-4" />
                <span>{t('scanOcr')}<span className="block text-xs text-mute">{t('scanOcrNote')}</span></span>
              </label>
              <button type="button" disabled={busy !== null || !folders || folders.length === 0} onClick={() => void prepare()} className={button}>
                {t('scanMakePdf')}
              </button>
            </>
          ) : (
            <div className="space-y-2">
              <p className="text-sm font-semibold">{prepared.file.name}</p>
              <p className="text-sm text-mute">
                {prepared.sure ? t('looksLike', { name: folderName(prepared.choice) }) : prepared.choice ? t('notSureTop', { name: folderName(prepared.choice) }) : t('noMatch')}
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