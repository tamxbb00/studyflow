import { buildPdf, type PdfPage } from './scan'

/* Makes a file smaller before it is saved, so the free storage lasts longer. Runs in the browser; nothing is sent anywhere.
   What it can shrink:
   - photos and pictures (jpg, png, webp): scaled down to 2200 pixels and saved again with good quality
   - scanned PDFs (pages that are only pictures): the pages are saved again as lighter pictures
   - Word (.docx) and PowerPoint (.pptx): the big pictures inside are made lighter
   Everything else (typed PDFs, old .doc and .ppt, text) is left as it is: it is already small, or cannot be made smaller safely.
   A result is used only when it is at least 10% smaller. If anything goes wrong, the original file is used. */

export type Compressed = { file: File; saved: number } /* saved = bytes won, 0 when the file was kept as it is */

const SIDE = 2200 /* longest side of a picture, in pixels */
const WORTH = 0.9 /* a result must be under 90% of the original to be used */

const extOf = (name: string): string => name.split('.').pop()?.toLowerCase() ?? ''

async function toBlob(canvas: HTMLCanvasElement, type: string, quality: number): Promise<Blob | null> {
  return new Promise((resolve) => canvas.toBlob(resolve, type, quality))
}

function drawn(bitmap: ImageBitmap, side: number, white: boolean): HTMLCanvasElement | null {
  const scale = Math.min(1, side / Math.max(bitmap.width, bitmap.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(bitmap.width * scale))
  canvas.height = Math.max(1, Math.round(bitmap.height * scale))
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  if (white) {
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
  }
  ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height)
  return canvas
}

/* True when any pixel of a small copy is see-through (a PNG with a clear background keeps its PNG form). */
function hasAlpha(bitmap: ImageBitmap): boolean {
  const c = drawn(bitmap, 200, false)
  const ctx = c?.getContext('2d')
  if (!c || !ctx) return false
  const px = ctx.getImageData(0, 0, c.width, c.height).data
  for (let i = 3; i < px.length; i += 4) if (px[i] < 250) return true
  return false
}

/* One picture. `keepFormat` is for pictures inside Word and PowerPoint, where the file name cannot change. */
async function shrinkImage(blob: Blob, ext: string, keepFormat: boolean, side: number): Promise<{ blob: Blob; ext: string } | null> {
  const bitmap = await createImageBitmap(blob, { imageOrientation: 'from-image' })
  try {
    const scaled = Math.max(bitmap.width, bitmap.height) > side
    if (ext === 'png' && (keepFormat || hasAlpha(bitmap))) {
      if (!scaled) return null /* a PNG that is not made smaller in pixels would not shrink */
      const c = drawn(bitmap, side, false)
      const out = c && (await toBlob(c, 'image/png', 1))
      return out && out.type === 'image/png' ? { blob: out, ext: 'png' } : null
    }
    if (ext === 'webp') {
      const c = drawn(bitmap, side, true)
      const out = c && (await toBlob(c, 'image/webp', 0.8))
      return out && out.type === 'image/webp' ? { blob: out, ext: 'webp' } : null
    }
    const c = drawn(bitmap, side, true)
    const out = c && (await toBlob(c, 'image/jpeg', 0.8))
    return out ? { blob: out, ext: ext === 'png' ? 'jpg' : ext } : null
  } finally {
    bitmap.close()
  }
}

async function compressPicture(file: File, ext: string): Promise<File | null> {
  if (file.size < 150 * 1024) return null /* already small */
  const out = await shrinkImage(file, ext, false, SIDE)
  if (!out || out.blob.size > file.size * WORTH) return null
  const name = out.ext === ext ? file.name : file.name.replace(/\.[^.]+$/, `.${out.ext}`)
  return new File([out.blob], name, { type: out.blob.type })
}

/* A scanned PDF is a pile of page pictures. They are saved again, lighter. A PDF with real text is left alone,
   because turning typed pages into pictures would make it bigger and the text could no longer be selected. */
async function compressScannedPdf(file: File): Promise<File | null> {
  if (file.size < 1_500_000) return null
  const pdfjs = await import('pdfjs-dist')
  const worker = await import('pdfjs-dist/build/pdf.worker.min.mjs?url')
  pdfjs.GlobalWorkerOptions.workerSrc = worker.default
  const task = pdfjs.getDocument({ data: new Uint8Array(await file.arrayBuffer()) })
  const doc = await task.promise
  try {
    if (doc.numPages > 60) return null
    let letters = 0
    const sample = Math.min(doc.numPages, 4)
    for (let i = 1; i <= sample; i++) {
      const content = await (await doc.getPage(i)).getTextContent()
      letters += content.items.reduce((n, it) => n + ('str' in it ? it.str.length : 0), 0)
    }
    if (letters / sample > 150) return null /* typed text: keep it as it is */

    const pages: PdfPage[] = []
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i)
      const base = page.getViewport({ scale: 1 })
      const viewport = page.getViewport({ scale: Math.min(2.5, 1600 / Math.max(base.width, base.height)) })
      const canvas = document.createElement('canvas')
      canvas.width = Math.round(viewport.width)
      canvas.height = Math.round(viewport.height)
      await page.render({ canvas, viewport, background: '#ffffff' }).promise
      const jpeg = await toBlob(canvas, 'image/jpeg', 0.7)
      if (!jpeg) return null
      pages.push({ jpeg: new Uint8Array(await jpeg.arrayBuffer()), width: canvas.width, height: canvas.height })
      await new Promise<void>((r) => setTimeout(r, 0)) /* let the screen breathe between pages */
    }
    const bytes = buildPdf(pages)
    if (bytes.length > file.size * 0.8) return null
    return new File([bytes as BlobPart], file.name, { type: 'application/pdf' })
  } finally {
    void task.destroy()
  }
}

/* A .docx or .pptx is a zip. The big pictures inside are saved again lighter, with the same names and formats. */
async function compressOffice(file: File): Promise<File | null> {
  if (file.size < 500 * 1024) return null
  const { unzipSync, zipSync } = await import('fflate')
  const parts = unzipSync(new Uint8Array(await file.arrayBuffer()))
  const out: Record<string, Uint8Array | [Uint8Array, { level: 0 }]> = {}
  let changed = 0
  for (const [name, data] of Object.entries(parts)) {
    const m = /^(?:word|ppt)\/media\/[^/]+\.(jpe?g|png)$/i.exec(name)
    if (m && data.length > 80 * 1024) {
      const e = m[1].toLowerCase()
      const kind = e === 'png' ? 'png' : 'jpg'
      try {
        const small = await shrinkImage(new Blob([data as BlobPart], { type: kind === 'png' ? 'image/png' : 'image/jpeg' }), kind, true, 1800)
        if (small && small.blob.size < data.length * WORTH) {
          out[name] = [new Uint8Array(await small.blob.arrayBuffer()), { level: 0 }]
          changed++
          continue
        }
      } catch {
        /* a picture that cannot be opened is kept as it was */
      }
      out[name] = [data, { level: 0 }]
      continue
    }
    out[name] = data
  }
  if (changed === 0) return null
  const zipped = zipSync(out, { level: 6 })
  if (zipped.length > file.size * WORTH) return null
  if (Object.keys(unzipSync(zipped)).length !== Object.keys(parts).length) return null /* safety check: nothing went missing */
  return new File([zipped as BlobPart], file.name, { type: file.type })
}

/* Never throws: when nothing can be saved, or something fails, the original file comes back with saved = 0. */
export async function compressFile(file: File): Promise<Compressed> {
  const ext = extOf(file.name)
  try {
    let result: File | null = null
    if (['jpg', 'jpeg', 'png', 'webp'].includes(ext)) result = await compressPicture(file, ext)
    else if (ext === 'pdf') result = await compressScannedPdf(file)
    else if (ext === 'docx' || ext === 'pptx') result = await compressOffice(file)
    if (result && result.size < file.size) return { file: result, saved: file.size - result.size }
  } catch {
    /* fall back to the original */
  }
  return { file, saved: 0 }
}

/* "2.4 MB" or "180 KB" */
export function sizeText(bytes: number): string {
  return bytes >= 1024 * 1024 ? `${(bytes / (1024 * 1024)).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`
}