import type { Lang } from '../i18n/translations'

/* Voice for StudyFlow, using the browser's own speech features (nothing is sent to our server).
   Listening: Chrome, Edge and Safari. Reading aloud: all modern browsers, if the device has a voice for the language. */

type RecResult = ArrayLike<{ transcript: string }> & { isFinal: boolean }
type RecEvent = { resultIndex: number; results: ArrayLike<RecResult> }
type Rec = {
  lang: string
  interimResults: boolean
  continuous: boolean
  onresult: ((e: RecEvent) => void) | null
  onerror: ((e: { error: string }) => void) | null
  onend: (() => void) | null
  start: () => void
  stop: () => void
}
type RecCtor = new () => Rec
type SpeechWindow = { SpeechRecognition?: RecCtor; webkitSpeechRecognition?: RecCtor }

const ctor = (): RecCtor | undefined => {
  if (typeof window === 'undefined') return undefined
  const w = window as unknown as SpeechWindow
  return w.SpeechRecognition ?? w.webkitSpeechRecognition
}

export const speechLang = (lang: Lang) => (lang === 'ta' ? 'ta-IN' : 'en-IN')
export const canListen = () => Boolean(ctor())
export const canSpeak = () => typeof window !== 'undefined' && 'speechSynthesis' in window && 'SpeechSynthesisUtterance' in window

/* Starts listening. onText gets everything heard in this session so far (the final words plus the guess in progress).
   onEnd gets an error code ('not-allowed', 'no-speech', ...) or nothing. Returns a function that stops listening. */
export function listen(lang: Lang, onText: (heard: string) => void, onEnd: (error?: string) => void): () => void {
  const Ctor = ctor()
  if (!Ctor) {
    onEnd('unsupported')
    return () => {}
  }
  const rec = new Ctor()
  rec.lang = speechLang(lang)
  rec.interimResults = true
  rec.continuous = false
  let error: string | undefined
  rec.onresult = (e) => {
    let heard = ''
    for (let i = 0; i < e.results.length; i++) heard += e.results[i][0].transcript
    onText(heard.trim())
  }
  rec.onerror = (e) => {
    error = e.error
  }
  rec.onend = () => onEnd(error === 'aborted' ? undefined : error)
  try {
    rec.start()
  } catch {
    onEnd('failed')
  }
  return () => {
    try {
      rec.stop()
    } catch {
      /* already stopped */
    }
  }
}

/* Text for the speaker: no markdown marks or [1] source numbers, one space between words. */
export function plainForSpeech(text: string): string {
  return text
    .replace(/\[(\d+)\]/g, ' ')
    .replace(/[*_#`>|~]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
}

/* Some browsers stop a long reading after about 15 seconds, so it is read in sentence-sized pieces. */
function pieces(text: string): string[] {
  const out: string[] = []
  let cur = ''
  for (const raw of text.match(/[^.!?।]+[.!?।]*\s*/g) ?? [text]) {
    const part = raw.trim()
    if (!part) continue
    if (cur && cur.length + part.length > 180) {
      out.push(cur)
      cur = ''
    }
    cur = cur ? `${cur} ${part}` : part
    while (cur.length > 240) {
      const cut = cur.lastIndexOf(' ', 200)
      const at = cut > 40 ? cut : 200
      out.push(cur.slice(0, at))
      cur = cur.slice(at).trim()
    }
  }
  if (cur) out.push(cur)
  return out
}

/* False only when the device has finished loading its voices and none is for this language. */
export function hasVoice(lang: Lang): boolean {
  if (!canSpeak()) return false
  const voices = window.speechSynthesis.getVoices()
  if (voices.length === 0) return true /* not loaded yet: try anyway */
  return voices.some((v) => v.lang.toLowerCase().startsWith(lang))
}

let run = 0

export function stopSpeaking() {
  run++
  if (canSpeak()) window.speechSynthesis.cancel()
}

export function speak(text: string, lang: Lang, onEnd: () => void) {
  if (!canSpeak()) return onEnd()
  const list = pieces(plainForSpeech(text))
  if (list.length === 0) return onEnd()
  window.speechSynthesis.cancel()
  const mine = ++run
  list.forEach((piece, i) => {
    const u = new SpeechSynthesisUtterance(piece)
    u.lang = speechLang(lang)
    u.rate = 0.95
    const done = () => {
      if (mine === run && i === list.length - 1) onEnd()
    }
    u.onend = done
    u.onerror = done
    window.speechSynthesis.speak(u)
  })
}