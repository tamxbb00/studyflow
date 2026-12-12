import { detectCorners, enhance, warp, type Mode } from './scan'

/* One scanned page. The picture is kept as a small JPEG (not a big canvas), so dozens of pages fit in a phone's memory. */
export type Page = { id: number; blob: Blob; width: number; height: number; thumb: string }

export const MAX_PAGES = 60

let counter = 0
const nextId = () => Date.now() * 1000 + (counter++ % 1000)

const toBlob = (c: HTMLCanvasElement, quality: number) =>
  new Promise<Blob>((resolve, reject) => c.toBlob((b) => (b ? resolve(b) : reject(new Error('blob'))), 'image/jpeg', quality))

/* Turns a finished page picture into a Page with a small thumbnail. */
export async function canvasToPage(canvas: HTMLCanvasElement): Promise<Page> {
  const k = Math.min(1, 160 / Math.max(canvas.width, canvas.height))
  const small = document.createElement('canvas')
  small.width = Math.max(1, Math.round(canvas.width * k))
  small.height = Math.max(1, Math.round(canvas.height * k))
  small.getContext('2d')?.drawImage(canvas, 0, 0, small.width, small.height)
  return { id: nextId(), blob: await toBlob(canvas, 0.72), width: canvas.width, height: canvas.height, thumb: small.toDataURL('image/jpeg', 0.6) }
}

/* Finds the page edges by itself, straightens and cleans it. Used when there is no time to drag the corners (many pages). */
export async function autoPage(source: HTMLCanvasElement, mode: Mode): Promise<Page> {
  const small = document.createElement('canvas')
  const k = Math.min(1, 320 / Math.max(source.width, source.height))
  small.width = Math.round(source.width * k)
  small.height = Math.round(source.height * k)
  const sctx = small.getContext('2d') as CanvasRenderingContext2D
  sctx.drawImage(source, 0, 0, small.width, small.height)
  const found = detectCorners(sctx.getImageData(0, 0, small.width, small.height))
  const corners = found.map((p) => ({ x: p.x / k, y: p.y / k }))
  return canvasToPage(enhance(warp(source, corners), mode))
}

/* Loads a photo, respecting its rotation, at most 1800 pixels on the long side. */
export async function loadPhoto(file: Blob): Promise<HTMLCanvasElement> {
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' })
  const scale = Math.min(1, 1800 / Math.max(bmp.width, bmp.height))
  const c = document.createElement('canvas')
  c.width = Math.round(bmp.width * scale)
  c.height = Math.round(bmp.height * scale)
  c.getContext('2d')?.drawImage(bmp, 0, 0, c.width, c.height)
  bmp.close()
  return c
}

/* Lets the browser paint between pages, so the screen does not freeze while many pages are processed. */
export const breathe = () => new Promise<void>((r) => setTimeout(r, 0)) 