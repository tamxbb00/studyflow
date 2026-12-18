/* Paste from the clipboard into an upload section: copied pictures, copied files, or copied text (kept as a .txt file). */

/* True when `accept` (like "image/*" or ".pdf,.txt") allows this file. An empty accept allows everything. */
export function allowed(file: File, accept: string): boolean {
  const rules = accept.split(',').map((r) => r.trim().toLowerCase()).filter(Boolean)
  if (rules.length === 0) return true
  const name = file.name.toLowerCase()
  return rules.some((r) => (r.startsWith('.') ? name.endsWith(r) : r.endsWith('/*') ? file.type.startsWith(r.slice(0, -1)) : file.type === r))
}

export function toFileList(files: File[]): FileList {
  const dt = new DataTransfer()
  for (const f of files) dt.items.add(f)
  return dt.files
}

const stamp = () => new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')
const extOf = (type: string) => (type.split('/')[1] || 'png').replace('jpeg', 'jpg').replace(/[^a-z0-9]/g, '') || 'png'

function textFile(text: string, accept: string): File[] {
  const f = new File([text], `pasted-${stamp()}.txt`, { type: 'text/plain' })
  return text.trim().length >= 2 && allowed(f, accept) ? [f] : []
}

/* The files in a paste event (Ctrl+V or long-press Paste). */
export function filesFromPaste(e: ClipboardEvent, accept: string): File[] {
  const out: File[] = []
  const data = e.clipboardData
  if (!data) return out
  for (const f of Array.from(data.files)) {
    const named = f.name && f.name !== 'image.png' ? f : new File([f], `pasted-${stamp()}.${extOf(f.type)}`, { type: f.type })
    if (allowed(named, accept)) out.push(named)
  }
  if (out.length === 0) out.push(...textFile(data.getData('text/plain'), accept))
  return out
}

/* Reads the clipboard when the Paste button is pressed. Returns null when the browser does not allow it (use Ctrl+V instead). */
export async function readClipboard(accept: string): Promise<File[] | null> {
  if (!navigator.clipboard?.read) return null
  try {
    const items = await navigator.clipboard.read()
    const out: File[] = []
    for (const item of items) {
      const img = item.types.find((t) => t.startsWith('image/'))
      if (img) {
        const blob = await item.getType(img)
        const f = new File([blob], `pasted-${stamp()}.${extOf(img)}`, { type: img })
        if (allowed(f, accept)) out.push(f)
      } else if (item.types.includes('text/plain')) {
        out.push(...textFile(await (await item.getType('text/plain')).text(), accept))
      }
    }
    return out
  } catch {
    return null
  }
}