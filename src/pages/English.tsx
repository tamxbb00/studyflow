import { useEffect, useRef, useState } from 'react'
import Reveal from '../components/Reveal'
import { useLang } from '../i18n/langContext'
import { getFeedback, newPassage, type Fail, type Feedback, type Passage } from '../lib/englishAi'

const field = 'w-full rounded-xl border border-line bg-glass2 px-3 py-2 text-sm text-ink outline-none focus:border-ink'
const card = 'space-y-3 rounded-2xl border border-line bg-glass p-5 backdrop-blur-md'
const small = 'btn rounded-xl border border-line bg-glass2 px-4 py-2 text-sm font-semibold text-ink disabled:opacity-50'

const TEXT = {
  en: {
    title: 'English practice', sub: 'Practise listening, speaking and writing. Fresh passages every time, answers and tips after you try.',
    note: 'This is for your own practice. It does not connect to Naan Mudhalvan or any test, and it never gives answers to real tests.',
    tabs: { listen: 'Listening', speak: 'Speaking', write: 'Writing' },
    level: 'Level', topic: 'Topic', topics: { daily: 'Daily life', campus: 'Campus', travel: 'Travel', workplace: 'Workplace', technology: 'Technology', health: 'Health', interview: 'Interview', news: 'News' },
    newp: 'New passage', loading: 'Please wait…', play: '▶ Play', stop: '■ Stop', speed: 'Speed', slow: 'Slow', normal: 'Normal', fast: 'Fast',
    nospeech: 'This browser cannot read aloud. Try Chrome.', check: 'Check answers', score: 'Score', transcript: 'Show passage', again: 'Next passage',
    listenHint: 'Press Play and listen first. Then answer.', right: 'Correct', wrong: 'Not quite',
    speakHint: 'Press the mic and speak for 20 to 60 seconds about the topic. Edit the text if the mic misheard.', mic: '🎤 Start speaking', micStop: '■ Stop',
    nomic: 'Speech recognition is not available here. Use Chrome, or type what you would say.',
    writeHint: 'Write an email, a paragraph or a short answer (at least a few sentences).', ph: 'Type here…', analyse: 'Get feedback',
    prompts: ['Introduce yourself in an interview.', 'Describe your college day.', 'Write an email asking your teacher for a leave.', 'Talk about a project you want to build.'],
    level2: 'Estimated level', strengths: 'Good points', fixes: 'Corrections', tips: 'Tips', before: 'You', after: 'Better', left: 'checks left today',
    e: { signin: 'Please sign in again.', limit: 'Daily limit reached. Come back tomorrow.', unavailable: 'The AI is busy. Try again in a moment.', network: 'No connection.', bad: 'Please write a little more.' },
  },
  ta: {
    title: 'ஆங்கிலப் பயிற்சி', sub: 'கேட்டல், பேசுதல், எழுதுதல் பயிற்சி. ஒவ்வொரு முறையும் புதிய பகுதி; முயன்ற பிறகு பதில்களும் குறிப்புகளும்.',
    note: 'இது உங்கள் சொந்த பயிற்சிக்கு மட்டும். நான் முதல்வன் அல்லது எந்தத் தேர்விலும் இணையாது; உண்மைத் தேர்வுக்கு பதில்களைத் தராது.',
    tabs: { listen: 'கேட்டல்', speak: 'பேசுதல்', write: 'எழுதுதல்' },
    level: 'நிலை', topic: 'தலைப்பு', topics: { daily: 'அன்றாட வாழ்க்கை', campus: 'கல்லூரி', travel: 'பயணம்', workplace: 'பணியிடம்', technology: 'தொழில்நுட்பம்', health: 'ஆரோக்கியம்', interview: 'நேர்காணல்', news: 'செய்தி' },
    newp: 'புதிய பகுதி', loading: 'காத்திருங்கள்…', play: '▶ ஒலிக்கவிடு', stop: '■ நிறுத்து', speed: 'வேகம்', slow: 'மெதுவாக', normal: 'சாதாரணம்', fast: 'வேகமாக',
    nospeech: 'இந்த உலாவி வாசிக்காது. Chrome பயன்படுத்துங்கள்.', check: 'பதில்களைச் சரிபார்', score: 'மதிப்பெண்', transcript: 'பகுதியைக் காட்டு', again: 'அடுத்த பகுதி',
    listenHint: 'முதலில் ஒலிக்கவிட்டுக் கேளுங்கள். பிறகு பதிலளியுங்கள்.', right: 'சரி', wrong: 'சரியல்ல',
    speakHint: 'மைக்கை அழுத்தி 20–60 விநாடி பேசுங்கள். மைக் தவறாகக் கேட்டிருந்தால் உரையைத் திருத்துங்கள்.', mic: '🎤 பேசத் தொடங்கு', micStop: '■ நிறுத்து',
    nomic: 'இங்கே பேச்சு அறிதல் இல்லை. Chrome பயன்படுத்துங்கள் அல்லது தட்டச்சு செய்யுங்கள்.',
    writeHint: 'மின்னஞ்சல், பத்தி அல்லது சிறு பதிலை எழுதுங்கள் (சில வாக்கியங்கள்).', ph: 'இங்கே எழுதுங்கள்…', analyse: 'கருத்துரை பெறு',
    prompts: ['நேர்காணலில் உங்களை அறிமுகப்படுத்துங்கள்.', 'உங்கள் கல்லூரி நாளை விவரியுங்கள்.', 'ஆசிரியரிடம் விடுப்பு கேட்டு மின்னஞ்சல் எழுதுங்கள்.', 'நீங்கள் உருவாக்க விரும்பும் திட்டத்தைப் பற்றிப் பேசுங்கள்.'],
    level2: 'மதிப்பிடப்பட்ட நிலை', strengths: 'நல்ல புள்ளிகள்', fixes: 'திருத்தங்கள்', tips: 'குறிப்புகள்', before: 'நீங்கள்', after: 'சிறந்தது', left: 'சரிபார்ப்புகள் இன்று மீதம்',
    e: { signin: 'மீண்டும் உள்நுழையுங்கள்.', limit: 'இன்றைய வரம்பு முடிந்தது. நாளை வாருங்கள்.', unavailable: 'AI பிசியாக உள்ளது. சிறிது நேரம் கழித்து முயலுங்கள்.', network: 'இணைப்பு இல்லை.', bad: 'இன்னும் சிறிது எழுதுங்கள்.' },
  },
}

type SR = { lang: string; continuous: boolean; interimResults: boolean; onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null; onend: (() => void) | null; start(): void; stop(): void }
const getSR = (): (new () => SR) | null => {
  const w = window as unknown as { SpeechRecognition?: new () => SR; webkitSpeechRecognition?: new () => SR }
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null
}

export default function English() {
  const { lang } = useLang()
  const s = TEXT[lang === 'ta' ? 'ta' : 'en']
  const [tab, setTab] = useState<'listen' | 'speak' | 'write'>('listen')
  const [err, setErr] = useState<Fail['reason'] | null>(null)

  // Listening
  const [level, setLevel] = useState('B1')
  const [topic, setTopic] = useState('daily')
  const [rate, setRate] = useState(0.95)
  const [passage, setPassage] = useState<Passage | null>(null)
  const [picked, setPicked] = useState<number[]>([])
  const [checked, setChecked] = useState(false)
  const [showText, setShowText] = useState(false)
  const [playing, setPlaying] = useState(false)
  const [busy, setBusy] = useState(false)

  // Speaking and writing
  const [spoken, setSpoken] = useState('')
  const [written, setWritten] = useState('')
  const [listening, setListening] = useState(false)
  const rec = useRef<SR | null>(null)
  const [fb, setFb] = useState<Feedback | null>(null)
  const [prompt] = useState(() => Math.floor(Math.random() * 4))

  useEffect(() => () => { window.speechSynthesis?.cancel(); rec.current?.stop() }, [])

  const newP = async () => {
    window.speechSynthesis?.cancel(); setPlaying(false)
    setBusy(true); setErr(null); setPassage(null); setPicked([]); setChecked(false); setShowText(false)
    const r = await newPassage(level, topic)
    if (r.ok) setPassage(r); else setErr(r.reason)
    setBusy(false)
  }
  const play = () => {
    const synth = window.speechSynthesis
    if (!synth || !passage) return
    if (playing) { synth.cancel(); setPlaying(false); return }
    const u = new SpeechSynthesisUtterance(passage.passage)
    u.lang = 'en-IN'; u.rate = rate
    u.onend = () => setPlaying(false); u.onerror = () => setPlaying(false)
    synth.cancel(); synth.speak(u); setPlaying(true)
  }
  const toggleMic = () => {
    if (listening) { rec.current?.stop(); return }
    const SR = getSR()
    if (!SR) return
    const r = new SR()
    r.lang = 'en-IN'; r.continuous = true; r.interimResults = false
    r.onresult = (e) => {
      const said = Array.from(e.results).map((x) => x[0].transcript).join(' ')
      setSpoken((t) => `${t} ${said}`.trim())
    }
    r.onend = () => setListening(false)
    rec.current = r; r.start(); setListening(true)
  }
  const analyse = async (kind: 'writing' | 'speaking') => {
    setBusy(true); setErr(null); setFb(null)
    const r = await getFeedback(kind, kind === 'writing' ? written : spoken)
    if (r.ok) setFb(r); else setErr(r.reason)
    setBusy(false)
  }
  const score = passage ? passage.questions.filter((q, i) => picked[i] === q.answer).length : 0
  const left = fb?.remaining ?? passage?.remaining

  return (
    <div className="mx-auto max-w-2xl space-y-5 pt-4">
      <Reveal type="fade-down">
        <h1 className="text-3xl font-bold">{s.title}</h1>
        <p className="mt-1 text-mute">{s.sub}</p>
      </Reveal>
      <p className="rounded-xl border border-line bg-glass2 p-3 text-sm">{s.note}</p>

      <div role="tablist" className="flex gap-2">
        {(['listen', 'speak', 'write'] as const).map((k) => (
          <button key={k} role="tab" aria-selected={tab === k} type="button" onClick={() => { setTab(k); setErr(null); setFb(null) }} className={`${small} flex-1 ${tab === k ? '!border-ink' : ''}`}>{s.tabs[k]}</button>
        ))}
      </div>

      {tab === 'listen' && (
        <section className={card}>
          <div className="grid grid-cols-2 gap-2">
            <label className="text-sm font-semibold">{s.level}
              <select value={level} onChange={(e) => setLevel(e.target.value)} className={`${field} mt-1`}>{['A2', 'B1', 'B2'].map((l) => <option key={l}>{l}</option>)}</select>
            </label>
            <label className="text-sm font-semibold">{s.topic}
              <select value={topic} onChange={(e) => setTopic(e.target.value)} className={`${field} mt-1`}>{Object.entries(s.topics).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select>
            </label>
          </div>
          <button type="button" disabled={busy} onClick={() => void newP()} className={small}>{busy ? s.loading : passage ? s.again : s.newp}</button>

          {passage && (
            <>
              <p className="text-sm text-mute">{s.listenHint}</p>
              <div className="flex flex-wrap items-center gap-2">
                <button type="button" onClick={play} className={small}>{playing ? s.stop : s.play}</button>
                <label className="text-sm">{s.speed}
                  <select value={rate} onChange={(e) => setRate(Number(e.target.value))} className={`${field} ml-2 !w-auto`}>
                    <option value={0.8}>{s.slow}</option><option value={0.95}>{s.normal}</option><option value={1.15}>{s.fast}</option>
                  </select>
                </label>
                {typeof window !== 'undefined' && !window.speechSynthesis && <span className="text-xs text-mute">{s.nospeech}</span>}
              </div>
              <ol className="space-y-4">
                {passage.questions.map((q, i) => (
                  <li key={i} className="space-y-2">
                    <p className="font-semibold">{i + 1}. {q.q}</p>
                    <div className="space-y-1">
                      {q.options.map((o, j) => {
                        const good = checked && j === q.answer
                        const bad = checked && picked[i] === j && j !== q.answer
                        return (
                          <label key={j} className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-sm ${good ? 'border-green-500' : bad ? 'border-red-500' : 'border-line'}`}>
                            <input type="radio" name={`q${i}`} disabled={checked} checked={picked[i] === j} onChange={() => setPicked((p) => { const n = [...p]; n[i] = j; return n })} />
                            <span>{o}</span>
                          </label>
                        )
                      })}
                    </div>
                    {checked && <p className="text-xs text-mute">{picked[i] === q.answer ? `✓ ${s.right}` : `✕ ${s.wrong}`} — {q.why}</p>}
                  </li>
                ))}
              </ol>
              {!checked ? (
                <button type="button" onClick={() => { setChecked(true); setShowText(true); window.speechSynthesis?.cancel(); setPlaying(false) }} className={small}>{s.check}</button>
              ) : (
                <>
                  <p className="text-lg font-bold">{s.score}: {score} / {passage.questions.length}</p>
                  <button type="button" onClick={() => setShowText((v) => !v)} className={small}>{s.transcript}</button>
                  {showText && <p className="rounded-xl border border-line bg-glass2 p-3 text-sm leading-relaxed">{passage.passage}</p>}
                </>
              )}
            </>
          )}
        </section>
      )}

      {tab === 'speak' && (
        <section className={card}>
          <p className="text-sm">{s.prompts[prompt]}</p>
          <p className="text-sm text-mute">{s.speakHint}</p>
          {getSR() ? <button type="button" onClick={toggleMic} className={small}>{listening ? s.micStop : s.mic}</button> : <p className="text-xs text-mute">{s.nomic}</p>}
          <textarea rows={6} value={spoken} onChange={(e) => setSpoken(e.target.value)} placeholder={s.ph} className={field} />
          <button type="button" disabled={busy || spoken.trim().length < 20} onClick={() => void analyse('speaking')} className={small}>{busy ? s.loading : s.analyse}</button>
        </section>
      )}

      {tab === 'write' && (
        <section className={card}>
          <p className="text-sm">{s.prompts[prompt]}</p>
          <p className="text-sm text-mute">{s.writeHint}</p>
          <textarea rows={8} value={written} onChange={(e) => setWritten(e.target.value)} placeholder={s.ph} className={field} />
          <button type="button" disabled={busy || written.trim().length < 20} onClick={() => void analyse('writing')} className={small}>{busy ? s.loading : s.analyse}</button>
        </section>
      )}

      {err && <p role="alert" className="rounded-xl border border-line bg-glass p-4 text-sm">{s.e[err]}</p>}

      {fb && tab !== 'listen' && (
        <section className={card} aria-live="polite">
          <p className="text-lg font-bold">{s.level2}: {fb.level}</p>
          <p className="text-sm">{fb.summary}</p>
          {fb.strengths.length > 0 && <div><h2 className="font-semibold">{s.strengths}</h2><ul className="list-disc pl-5 text-sm">{fb.strengths.map((x, i) => <li key={i}>{x}</li>)}</ul></div>}
          {fb.fixes.length > 0 && (
            <div className="space-y-2"><h2 className="font-semibold">{s.fixes}</h2>
              {fb.fixes.map((f, i) => (
                <div key={i} className="rounded-xl border border-line bg-glass2 p-3 text-sm">
                  <p><span className="text-mute">{s.before}:</span> {f.original}</p>
                  <p><span className="text-mute">{s.after}:</span> <strong>{f.better}</strong></p>
                  <p className="text-xs text-mute">{f.why}</p>
                </div>
              ))}
            </div>
          )}
          {fb.tips.length > 0 && <div><h2 className="font-semibold">{s.tips}</h2><ul className="list-disc pl-5 text-sm">{fb.tips.map((x, i) => <li key={i}>{x}</li>)}</ul></div>}
        </section>
      )}
      {left !== undefined && <p className="text-xs text-mute">{left} {s.left}</p>}
    </div>
  )
}