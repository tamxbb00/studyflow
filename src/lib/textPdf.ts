/* Turns typed text into a PDF, in the browser.
   - recordPdf draws A4 pages on a canvas, so Tamil and code both come out right (used for lab records).
   - resumePdf writes real, selectable text, which job sites can read (English letters only). */
import { buildPdf, type PdfPage } from './scan'

export type Block =
  | { kind: 'title' | 'heading' | 'text' | 'code'; text: string }
  | { kind: 'gap' }
  | { kind: 'break' } // start a new page

/* Splits one paragraph into lines that fit. Words stay whole unless one is longer than the line. */
export function wrapLine(text: string, max: number, width: (s: string) => number): string[] {
  const indent = /^\s*/.exec(text)?.[0] ?? ''
  const out: string[] = []
  let line = ''
  for (const word of text.slice(indent.length).split(/(\s+)/)) {
    if (!word) continue
    const next = (line || (out.length ? '' : indent)) + word
    if (width(next) <= max) {
      line = next
      continue
    }
    if (line.trim()) out.push(line.trimEnd())
    line = ''
    if (!word.trim()) continue
    const Seg = (Intl as { Segmenter?: typeof Intl.Segmenter }).Segmenter
    const letters = Seg ? [...new Seg().segment(word)].map((s) => s.segment) : Array.from(word)
    for (const ch of letters) {
      if (width(line + ch) > max && line) {
        out.push(line)
        line = ''
      }
      line += ch
    }
  }
  if (line.trim() || out.length === 0) out.push(line.trimEnd())
  return out
}

const W = 1240
const H = 1754
const LEFT = 130
const RIGHT = 90
const TOP = 110
const BOTTOM = 120
const STYLE = {
  title: { font: 'bold 38px serif', step: 56 },
  heading: { font: 'bold 28px serif', step: 44 },
  text: { font: '27px serif', step: 40 },
  code: { font: '23px monospace', step: 32 },
}

export function recordPdf(blocks: Block[]): Uint8Array {
  const pages: PdfPage[] = []
  const canvas = document.createElement('canvas')
  canvas.width = W
  canvas.height = H
  const ctx = canvas.getContext('2d') as CanvasRenderingContext2D
  let y = TOP
  let used = false

  const clear = () => {
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, W, H)
    ctx.strokeStyle = '#000'
    ctx.lineWidth = 2
    ctx.strokeRect(LEFT - 45, TOP - 55, W - LEFT - RIGHT + 90, H - TOP - BOTTOM + 110)
    ctx.fillStyle = '#000'
    y = TOP
    used = false
  }
  const flush = () => {
    ctx.font = '22px serif'
    ctx.textAlign = 'center'
    ctx.fillText(String(pages.length + 1), W / 2, H - 25)
    ctx.textAlign = 'left'
    const b64 = canvas.toDataURL('image/jpeg', 0.85).split(',')[1]
    pages.push({ jpeg: Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)), width: W, height: H })
    clear()
  }

  clear()
  for (const block of blocks) {
    if (block.kind === 'break') {
      if (used) flush()
      continue
    }
    if (block.kind === 'gap') {
      if (used) y += 24
      continue
    }
    const style = STYLE[block.kind]
    ctx.font = style.font
    if (block.kind === 'heading' && y + style.step * 3 > H - BOTTOM && used) flush() // no heading alone at the bottom
    for (const paragraph of block.text.replace(/\r/g, '').replace(/\t/g, '    ').split('\n')) {
      ctx.font = style.font
      for (const line of wrapLine(paragraph, W - LEFT - RIGHT, (s) => ctx.measureText(s).width)) {
        if (y + style.step > H - BOTTOM) flush()
        ctx.font = style.font
        const centred = block.kind === 'title'
        ctx.textAlign = centred ? 'center' : 'left'
        ctx.fillText(line, centred ? W / 2 : LEFT, y + style.step * 0.7)
        ctx.textAlign = 'left'
        y += style.step
        used = true
      }
    }
  }
  if (used || pages.length === 0) flush()
  return buildPdf(pages)
}

export type Line = { text: string; size: number; bold?: boolean; gap?: number; rule?: boolean }

/* The built-in PDF fonts only know Western letters, so common signs are swapped and anything else becomes '?'. */
export const latin = (s: string): string =>
  s
    .replace(/[‘’]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/[–—]/g, '-')
    .replace(/•/g, '·')
    .replace(/₹/g, 'Rs.')
    .replace(/\t/g, ' ')
    .replace(/[^\x20-\x7e\xa0-\xff]/g, '?')

export function textPdfBytes(lines: Line[], measure: (s: string, size: number, bold: boolean) => number): Uint8Array {
  const PW = 595
  const PH = 842
  const M = 48
  const pages: string[] = ['']
  let y = PH - M
  const esc = (s: string) => s.replace(/[\\()]/g, '\\$&')
  for (const l of lines) {
    y -= l.gap ?? 0
    const bold = l.bold ?? false
    const step = l.size * 1.4
    for (const part of wrapLine(latin(l.text), PW - M * 2, (s) => measure(s, l.size, bold))) {
      if (y - step < M) {
        pages.push('')
        y = PH - M
      }
      y -= step
      pages[pages.length - 1] += `BT /F${bold ? 2 : 1} ${l.size} Tf ${M} ${y.toFixed(1)} Td (${esc(part)}) Tj ET\n`
    }
    if (l.rule) {
      y -= 4
      pages[pages.length - 1] += `0.6 w ${M} ${y.toFixed(1)} m ${PW - M} ${y.toFixed(1)} l S\n`
    }
  }

  const bodies: string[] = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    `<< /Type /Pages /Kids [${pages.map((_, i) => `${5 + i * 2} 0 R`).join(' ')}] /Count ${pages.length} >>`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold /Encoding /WinAnsiEncoding >>',
  ]
  pages.forEach((content, i) => {
    bodies.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${PW} ${PH}] /Resources << /Font << /F1 3 0 R /F2 4 0 R >> >> /Contents ${6 + i * 2} 0 R >>`)
    bodies.push(`<< /Length ${content.length} >>\nstream\n${content}\nendstream`)
  })
  let pdf = '%PDF-1.4\n'
  const offsets = bodies.map((body, i) => {
    const at = pdf.length
    pdf += `${i + 1} 0 obj\n${body}\nendobj\n`
    return at
  })
  const xref = pdf.length
  pdf += `xref\n0 ${bodies.length + 1}\n0000000000 65535 f \n`
  for (const at of offsets) pdf += `${String(at).padStart(10, '0')} 00000 n \n`
  pdf += `trailer\n<< /Size ${bodies.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF\n`
  return Uint8Array.from(pdf, (c) => c.charCodeAt(0)) // every character is below 256, so one byte each
}

export function resumePdf(lines: Line[]): Uint8Array {
  const ctx = document.createElement('canvas').getContext('2d') as CanvasRenderingContext2D
  return textPdfBytes(lines, (s, size, bold) => {
    ctx.font = `${bold ? 'bold ' : ''}${size}px Helvetica, Arial, sans-serif`
    return ctx.measureText(s).width * 1.08 // a little room in case the phone measures with a narrower font
  })
}

export function downloadPdf(bytes: Uint8Array, name: string): void {
  const url = URL.createObjectURL(new Blob([bytes as BlobPart], { type: 'application/pdf' }))
  const a = document.createElement('a')
  a.href = url
  a.download = name
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 60_000)
}