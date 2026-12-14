import { useEffect, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import MicButton from '../components/MicButton'
import ReadAloudButton from '../components/ReadAloudButton'
import Reveal from '../components/Reveal'
import { useLang } from '../i18n/langContext'
import { askAi } from '../lib/askAi'
import { excerptBlock, findExcerpts } from '../lib/chatNotes'

type Msg = { role: 'user' | 'assistant'; content: string; sources?: string[]; searched?: boolean }

const button = 'btn rounded-xl border border-line bg-glass2 px-4 py-3 font-semibold text-ink disabled:opacity-50'

/* A chat with the study helper. It looks in the student's own notes first and sends only the matching parts (never whole files),
   then answers from them and says so, or says clearly that the answer is not from the notes. The chat has its own daily limit. */
export default function Chat() {
  const { t, lang } = useLang()
  const [msgs, setMsgs] = useState<Msg[]>([])
  const [input, setInput] = useState('')
  const [useNotes, setUseNotes] = useState(true)
  const [busy, setBusy] = useState(false)
  const [left, setLeft] = useState<number | null>(null)
  const bottom = useRef<HTMLDivElement>(null)
  const spoken = useRef('') /* what was already typed when the microphone was tapped */
  const [micMsg, setMicMsg] = useState<string | null>(null)

  useEffect(() => {
    bottom.current?.scrollIntoView({ behavior: 'smooth', block: 'end' })
  }, [msgs, busy])

  async function send() {
    const q = input.trim()
    if (!q || busy) return
    setInput('')
    setBusy(true)
    const history = msgs.slice(-6).map(({ role, content }) => ({ role, content }))
    setMsgs((m) => [...m, { role: 'user', content: q }])
    const found = useNotes ? await findExcerpts(q) : []
    const r = await askAi({ task: 'chat', text: excerptBlock(found), question: q, history, lang }, { quiet: true })
    setBusy(false)
    if (r.ok) {
      setLeft(r.remaining)
      setMsgs((m) => [...m, { role: 'assistant', content: r.answer, sources: found.map((e) => e.name), searched: useNotes }])
    } else {
      setMsgs((m) => m.slice(0, -1)) // the question was not answered, so take it back into the box
      setInput(q)
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4 pt-4">
      <Link to="/dashboard" className="backlink text-sm text-mute hover:text-ink">← {t('backToDashboard')}</Link>
      <Reveal type="fade-down">
        <h1 className="text-3xl font-bold">{t('chatTitle')}</h1>
        <p className="mt-1 text-mute">{t('chatHint')}</p>
      </Reveal>

      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <label className="flex items-center gap-2">
          <input type="checkbox" checked={useNotes} onChange={(e) => setUseNotes(e.target.checked)} />
          {t('chatUseNotes')}
        </label>
        <div className="flex items-center gap-3 text-mute">
          {left !== null && <span>{t('aiRemaining', { count: String(left) })}</span>}
          {msgs.length > 0 && (
            <button type="button" disabled={busy} onClick={() => setMsgs([])} className="underline hover:text-ink disabled:opacity-50">{t('chatNew')}</button>
          )}
        </div>
      </div>

      <div className="space-y-3" aria-live="polite">
        {msgs.length === 0 && <p className="rounded-2xl border border-line bg-glass p-4 text-sm text-mute backdrop-blur-md">{t('chatEmpty')}</p>}
        {msgs.map((m, i) => (
          <div key={i} className={m.role === 'user' ? 'flex justify-end' : 'flex justify-start'}>
            <div className={`max-w-[90%] space-y-1 rounded-2xl border border-line px-4 py-3 text-sm backdrop-blur-md ${m.role === 'user' ? 'bg-glass2' : 'bg-glass'}`}>
              <p className="whitespace-pre-wrap leading-relaxed">{m.content}</p>
              {m.role === 'assistant' && m.searched && (
                <p className="text-xs text-mute">{m.sources && m.sources.length > 0 ? t('chatFrom', { names: m.sources.map((s, n) => `[${n + 1}] ${s}`).join(', ') }) : t('chatNoNotes')}</p>
              )}
              {m.role === 'assistant' && <ReadAloudButton text={m.content} />}
            </div>
          </div>
        ))}
        {busy && <p className="text-sm text-mute">{t('chatThinking')}</p>}
        <div ref={bottom} />
      </div>

      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault()
          void send()
        }}
      >
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          maxLength={1000}
          placeholder={t('chatPlaceholder')}
          aria-label={t('chatPlaceholder')}
          className="min-w-0 flex-1 rounded-xl border border-line bg-glass2 px-4 py-3 text-ink outline-none focus:border-ink"
        />
        <MicButton
          onStart={() => {
            spoken.current = input.trim() ? `${input.trim()} ` : ''
          }}
          onText={(heard) => setInput((spoken.current + heard).slice(0, 1000))}
          onMessage={setMicMsg}
        />
        <button type="submit" disabled={busy || !input.trim()} className={button}>{t('chatSend')}</button>
      </form>
      {micMsg && <p role="status" className="text-xs text-mute">{micMsg}</p>}
      <p className="text-xs text-mute">{t('chatNotice')}</p>
    </div>
  )
}