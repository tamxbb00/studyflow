import { useRef, useState, type ChangeEvent } from 'react'
import { useLang } from '../i18n/langContext'
import { supabase } from '../lib/supabase'

const button = 'btn rounded-xl border border-line bg-glass2 px-4 py-2 text-sm font-semibold text-ink disabled:opacity-50'
const MAX_PAGES = 4

/* A phone photo is large, so it is shrunk to at most 1600 pixels and saved as JPEG before it is sent. */
async function shrink(file: File): Promise<string> {
  const picture = await createImageBitmap(file, { imageOrientation: 'from-image' })
  const scale = Math.min(1, 1600 / Math.max(picture.width, picture.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.round(picture.width * scale)
  canvas.height = Math.round(picture.height * scale)
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('no canvas')
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, 0, canvas.width, canvas.height)
  ctx.drawImage(picture, 0, 0, canvas.width, canvas.height)
  picture.close()
  return canvas.toDataURL('image/jpeg', 0.8)
}

/* "Take photo" and "Upload photo" for students who cannot type: the handwriting is read and handed to onText. */
export default function AnswerPhoto({ disabled, onText, onBusy }: { disabled: boolean; onText: (text: string) => void; onBusy: (busy: boolean) => void }) {
  const { lang } = useLang()
  const tx = (en: string, ta: string) => (lang === 'ta' ? ta : en)
  const camera = useRef<HTMLInputElement>(null)
  const upload = useRef<HTMLInputElement>(null)
  const [status, setStatus] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  /* Returns the text, or a message saying why it could not be read. */
  async function read(file: File): Promise<{ text?: string; problem?: string }> {
    const unreadable = tx('This photo could not be opened. Use a JPG or PNG.', 'இந்தப் படத்தைத் திறக்க முடியவில்லை. JPG அல்லது PNG பயன்படுத்தவும்.')
    const failed = tx('Could not read the photo now. Try again later, or type the answer.', 'இப்போது படத்தைப் படிக்க முடியவில்லை. பிறகு முயற்சிக்கவும், அல்லது தட்டச்சு செய்யவும்.')
    let image: string
    try {
      image = await shrink(file)
    } catch {
      return { problem: unreadable }
    }
    const token = (await supabase?.auth.getSession())?.data.session?.access_token
    if (!token) return { problem: tx('Please sign in again.', 'மீண்டும் உள்நுழையவும்.') }
    try {
      const r = await fetch('/api/read', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
        body: JSON.stringify({ image }),
      })
      if (r.status === 429) return { problem: tx('You have used today’s photo limit.', 'இன்றைய பட வரம்பு முடிந்தது.') }
      if (!r.ok) return { problem: failed }
      const { text } = (await r.json()) as { text?: string }
      if (!text) return { problem: tx('No writing found. Take a clearer, closer photo.', 'எழுத்து எதுவும் தெரியவில்லை. அருகில் தெளிவாகப் படம் எடுக்கவும்.') }
      return { text }
    } catch {
      return { problem: failed }
    }
  }

  async function pick(e: ChangeEvent<HTMLInputElement>) {
    const chosen = Array.from(e.target.files ?? [])
    e.target.value = '' // so the same photo can be chosen again
    if (chosen.length === 0) return
    const files = chosen.slice(0, MAX_PAGES)
    setBusy(true)
    onBusy(true)
    let problem: string | null = null
    for (let i = 0; i < files.length; i++) {
      setStatus(tx(`Reading page ${i + 1} of ${files.length}...`, `பக்கம் ${i + 1} / ${files.length} படிக்கிறது...`))
      const result = await read(files[i])
      if (!result.text) {
        problem = tx(`Page ${i + 1}: `, `பக்கம் ${i + 1}: `) + result.problem
        break
      }
      onText(result.text)
    }
    const extra = chosen.length > MAX_PAGES ? tx(` Only the first ${MAX_PAGES} photos were used.`, ` முதல் ${MAX_PAGES} படங்கள் மட்டும் பயன்படுத்தப்பட்டன.`) : ''
    setStatus((problem ?? tx('Done. Check the text and fix any mistakes before getting feedback.', 'முடிந்தது. கருத்து பெறும் முன் உரையைச் சரிபார்த்து பிழைகளைத் திருத்தவும்.')) + extra)
    setBusy(false)
    onBusy(false)
  }

  return (
    <div className="space-y-2 rounded-xl border border-line p-3">
      <p className="text-sm font-semibold">{tx('Hard to type? Write on paper and add a photo.', 'தட்டச்சு கடினமா? தாளில் எழுதி படம் சேர்க்கவும்.')}</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={disabled || busy} onClick={() => camera.current?.click()} className={button}>📷 {tx('Take photo', 'படம் எடு')}</button>
        <button type="button" disabled={disabled || busy} onClick={() => upload.current?.click()} className={button}>⬆ {tx('Upload photo', 'படம் பதிவேற்று')}</button>
      </div>
      <input ref={camera} type="file" accept="image/*" capture="environment" hidden onChange={(e) => void pick(e)} />
      <input ref={upload} type="file" accept="image/*" multiple hidden onChange={(e) => void pick(e)} />
      {status && <p role="status" className="text-sm">{status}</p>}
      <p className="text-xs text-mute">{tx('The photo is sent to an AI service to read it. Do not include your name or roll number.', 'படத்தைப் படிக்க அது AI சேவைக்கு அனுப்பப்படும். உங்கள் பெயர் அல்லது பதிவெண்ணைச் சேர்க்க வேண்டாம்.')}</p>
    </div>
  )
}