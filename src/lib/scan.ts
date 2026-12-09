/* The page scanner's image maths, all in the browser: find the page edges, straighten the page, clean it up, make a PDF. */
export type Pt = { x: number; y: number }
export type Mode = 'color' | 'gray' | 'bw'

/* Order four points as top-left, top-right, bottom-right, bottom-left. */
export function orderCorners(p: Pt[]): Pt[] {
  const sum = (a: Pt) => a.x + a.y
  const diff = (a: Pt) => a.x - a.y
  const tl = p.reduce((a, b) => (sum(b) < sum(a) ? b : a))
  const br = p.reduce((a, b) => (sum(b) > sum(a) ? b : a))
  const tr = p.reduce((a, b) => (diff(b) > diff(a) ? b : a))
  const bl = p.reduce((a, b) => (diff(b) < diff(a) ? b : a))
  return [tl, tr, br, bl]
}

const inset = (w: number, h: number): Pt[] => {
  const mx = w * 0.06
  const my = h * 0.06
  return [{ x: mx, y: my }, { x: w - mx, y: my }, { x: w - mx, y: h - my }, { x: mx, y: h - my }]
}

/* Finds a page lying on a darker table: the biggest bright area. Falls back to a box just inside the photo. */
export function detectCorners(img: ImageData): Pt[] {
  const { width: w, height: h, data } = img
  const gray = new Uint8Array(w * h)
  const hist = new Array<number>(256).fill(0)
  for (let i = 0; i < w * h; i++) {
    const g = Math.round(0.299 * data[i * 4] + 0.587 * data[i * 4 + 1] + 0.114 * data[i * 4 + 2])
    gray[i] = g
    hist[g]++
  }
  // Otsu: the brightness that best separates dark table from bright page.
  let sumAll = 0
  for (let t = 0; t < 256; t++) sumAll += t * hist[t]
  let wB = 0
  let sumB = 0
  let best = 0
  let threshold = 128
  for (let t = 0; t < 256; t++) {
    wB += hist[t]
    if (wB === 0) continue
    const wF = w * h - wB
    if (wF === 0) break
    sumB += t * hist[t]
    const between = wB * wF * (sumB / wB - (sumAll - sumB) / wF) ** 2
    if (between > best) {
      best = between
      threshold = t
    }
  }
  // Largest connected bright area, so specks and a bright corner do not fool us.
  const label = new Int32Array(w * h)
  let bestLabel = 0
  let bestSize = 0
  let next = 0
  const stack: number[] = []
  for (let s = 0; s < w * h; s++) {
    if (gray[s] <= threshold || label[s] !== 0) continue
    next++
    let size = 0
    stack.push(s)
    label[s] = next
    while (stack.length) {
      const p = stack.pop() as number
      size++
      const x = p % w
      const y = (p - x) / w
      if (x > 0 && gray[p - 1] > threshold && label[p - 1] === 0) { label[p - 1] = next; stack.push(p - 1) }
      if (x < w - 1 && gray[p + 1] > threshold && label[p + 1] === 0) { label[p + 1] = next; stack.push(p + 1) }
      if (y > 0 && gray[p - w] > threshold && label[p - w] === 0) { label[p - w] = next; stack.push(p - w) }
      if (y < h - 1 && gray[p + w] > threshold && label[p + w] === 0) { label[p + w] = next; stack.push(p + w) }
    }
    if (size > bestSize) {
      bestSize = size
      bestLabel = next
    }
  }
  const fraction = bestSize / (w * h)
  if (bestLabel === 0 || fraction < 0.12 || fraction > 0.97) return inset(w, h)
  const pts: Pt[] = []
  const ext = { tl: { x: 0, y: 0, v: Infinity }, br: { x: 0, y: 0, v: -Infinity }, tr: { x: 0, y: 0, v: -Infinity }, bl: { x: 0, y: 0, v: Infinity } }
  for (let p = 0; p < w * h; p++) {
    if (label[p] !== bestLabel) continue
    const x = p % w
    const y = (p - x) / w
    if (x + y < ext.tl.v) ext.tl = { x, y, v: x + y }
    if (x + y > ext.br.v) ext.br = { x, y, v: x + y }
    if (x - y > ext.tr.v) ext.tr = { x, y, v: x - y }
    if (x - y < ext.bl.v) ext.bl = { x, y, v: x - y }
  }
  pts.push(ext.tl, ext.tr, ext.br, ext.bl)
  return pts.map((p) => ({ x: p.x, y: p.y }))
}

/* Solves for the 3x3 perspective matrix that maps the rectangle (0,0)-(w,h) onto the four source corners. */
function homography(src: Pt[], w: number, h: number): number[] {
  const dst = [{ x: 0, y: 0 }, { x: w, y: 0 }, { x: w, y: h }, { x: 0, y: h }]
  const A: number[][] = []
  for (let i = 0; i < 4; i++) {
    const { x, y } = dst[i]
    const { x: u, y: v } = src[i]
    A.push([x, y, 1, 0, 0, 0, -u * x, -u * y, u])
    A.push([0, 0, 0, x, y, 1, -v * x, -v * y, v])
  }
  for (let c = 0; c < 8; c++) {
    let piv = c
    for (let r = c + 1; r < 8; r++) if (Math.abs(A[r][c]) > Math.abs(A[piv][c])) piv = r
    ;[A[c], A[piv]] = [A[piv], A[c]]
    for (let r = 0; r < 8; r++) {
      if (r === c) continue
      const f = A[r][c] / A[c][c]
      for (let k = c; k < 9; k++) A[r][k] -= f * A[c][k]
    }
  }
  return [...A.slice(0, 8).map((row, i) => row[8] / row[i]), 1]
}

const dist = (a: Pt, b: Pt) => Math.hypot(a.x - b.x, a.y - b.y)

/* Straightens the page: cuts out the quadrilateral and stretches it to a rectangle. */
export function warp(source: HTMLCanvasElement, corners: Pt[], maxSide = 1600): HTMLCanvasElement {
  const q = orderCorners(corners)
  let w = (dist(q[0], q[1]) + dist(q[3], q[2])) / 2
  let h = (dist(q[0], q[3]) + dist(q[1], q[2])) / 2
  const scale = Math.min(1, maxSide / Math.max(w, h))
  w = Math.max(16, Math.round(w * scale))
  h = Math.max(16, Math.round(h * scale))
  const H = homography(q, w, h)
  const sctx = source.getContext('2d') as CanvasRenderingContext2D
  const sd = sctx.getImageData(0, 0, source.width, source.height)
  const out = document.createElement('canvas')
  out.width = w
  out.height = h
  const octx = out.getContext('2d') as CanvasRenderingContext2D
  const od = octx.createImageData(w, h)
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const d = H[6] * x + H[7] * y + 1
      const u = (H[0] * x + H[1] * y + H[2]) / d
      const v = (H[3] * x + H[4] * y + H[5]) / d
      const x0 = Math.max(0, Math.min(source.width - 2, Math.floor(u)))
      const y0 = Math.max(0, Math.min(source.height - 2, Math.floor(v)))
      const fx = Math.max(0, Math.min(1, u - x0))
      const fy = Math.max(0, Math.min(1, v - y0))
      const o = (y * w + x) * 4
      for (let c = 0; c < 3; c++) {
        const p00 = sd.data[(y0 * source.width + x0) * 4 + c]
        const p10 = sd.data[(y0 * source.width + x0 + 1) * 4 + c]
        const p01 = sd.data[((y0 + 1) * source.width + x0) * 4 + c]
        const p11 = sd.data[((y0 + 1) * source.width + x0 + 1) * 4 + c]
        od.data[o + c] = p00 * (1 - fx) * (1 - fy) + p10 * fx * (1 - fy) + p01 * (1 - fx) * fy + p11 * fx * fy
      }
      od.data[o + 3] = 255
    }
  }
  octx.putImageData(od, 0, 0)
  return out
}

/* Cleans the page: grey with stretched contrast, or black and white that removes shadows (adaptive threshold). */
export function enhance(canvas: HTMLCanvasElement, mode: Mode): HTMLCanvasElement {
  if (mode === 'color') return canvas
  const { width: w, height: h } = canvas
  const ctx = canvas.getContext('2d') as CanvasRenderingContext2D
  const img = ctx.getImageData(0, 0, w, h)
  const g = new Float32Array(w * h)
  for (let i = 0; i < w * h; i++) g[i] = 0.299 * img.data[i * 4] + 0.587 * img.data[i * 4 + 1] + 0.114 * img.data[i * 4 + 2]

  if (mode === 'gray') {
    const sorted = Float32Array.from(g).sort()
    const lo = sorted[Math.floor(sorted.length * 0.02)]
    const hi = sorted[Math.floor(sorted.length * 0.98)]
    const range = Math.max(1, hi - lo)
    for (let i = 0; i < w * h; i++) {
      const v = Math.max(0, Math.min(255, ((g[i] - lo) / range) * 255))
      img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v
    }
  } else {
    // Bradley adaptive threshold using an integral image: a pixel is ink when clearly darker than its neighbourhood.
    const I = new Float64Array((w + 1) * (h + 1))
    for (let y = 0; y < h; y++) {
      let row = 0
      for (let x = 0; x < w; x++) {
        row += g[y * w + x]
        I[(y + 1) * (w + 1) + x + 1] = I[y * (w + 1) + x + 1] + row
      }
    }
    const r = Math.max(8, Math.round(Math.min(w, h) / 16))
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const x0 = Math.max(0, x - r)
        const x1 = Math.min(w - 1, x + r)
        const y0 = Math.max(0, y - r)
        const y1 = Math.min(h - 1, y + r)
        const area = (x1 - x0 + 1) * (y1 - y0 + 1)
        const s = I[(y1 + 1) * (w + 1) + x1 + 1] - I[y0 * (w + 1) + x1 + 1] - I[(y1 + 1) * (w + 1) + x0] + I[y0 * (w + 1) + x0]
        const v = g[y * w + x] * area < s * 0.85 ? 0 : 255
        const o = (y * w + x) * 4
        img.data[o] = img.data[o + 1] = img.data[o + 2] = v
      }
    }
  }
  ctx.putImageData(img, 0, 0)
  return canvas
}

export type PdfPage = { jpeg: Uint8Array; width: number; height: number }

/* Builds a PDF with one page per image. The pages keep each photo's shape, 595 points wide. */
export function buildPdf(pages: PdfPage[]): Uint8Array {
  const enc = new TextEncoder()
  const parts: Uint8Array[] = []
  const offsets: number[] = []
  let length = 0
  const push = (b: Uint8Array | string) => {
    const bytes = typeof b === 'string' ? enc.encode(b) : b
    parts.push(bytes)
    length += bytes.length
  }
  const obj = (n: number, body: Uint8Array | string, tail = '') => {
    offsets[n] = length
    push(`${n} 0 obj\n`)
    push(body)
    push(`${tail}\nendobj\n`)
  }
  push('%PDF-1.4\n%\xE2\xE3\xCF\xD3\n')
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>')
  const kids = pages.map((_, i) => `${3 + i * 3} 0 R`).join(' ')
  obj(2, `<< /Type /Pages /Kids [${kids}] /Count ${pages.length} >>`)
  pages.forEach((p, i) => {
    const page = 3 + i * 3
    const W = 595
    const H = Math.round((p.height / p.width) * W)
    obj(page, `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${W} ${H}] /Resources << /XObject << /Im${i} ${page + 2} 0 R >> >> /Contents ${page + 1} 0 R >>`)
    const content = `q ${W} 0 0 ${H} 0 0 cm /Im${i} Do Q`
    obj(page + 1, `<< /Length ${content.length} >>\nstream\n${content}\nendstream`)
    offsets[page + 2] = length
    push(`${page + 2} 0 obj\n<< /Type /XObject /Subtype /Image /Width ${p.width} /Height ${p.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${p.jpeg.length} >>\nstream\n`)
    push(p.jpeg)
    push('\nendstream\nendobj\n')
  })
  const count = 3 + pages.length * 3
  const xref = length
  push(`xref\n0 ${count}\n0000000000 65535 f \n`)
  for (let n = 1; n < count; n++) push(`${String(offsets[n]).padStart(10, '0')} 00000 n \n`)
  push(`trailer\n<< /Size ${count} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`)
  const out = new Uint8Array(length)
  let at = 0
  for (const b of parts) {
    out.set(b, at)
    at += b.length
  }
  return out
}