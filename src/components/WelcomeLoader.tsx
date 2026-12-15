import { useEffect, useRef, useState } from 'react'
import { useAuth } from '../lib/authContext'
import { supabase } from '../lib/supabase'
import './WelcomeLoader.css'

/* The words, one colour each. A word with no colour stays white. */
const WORDS: { text: string; color?: string }[] = [
  { text: 'STUDY' },
  { text: 'SMART,', color: '#b57bff' },
  { text: 'STAY' },
  { text: 'FOCUSED,', color: '#ff6ad5' },
  { text: 'SUCCEED', color: '#4ff0c8' },
  { text: 'WITH' },
  { text: 'TAMXWIZE', color: '#ff2a3b' },
]
const SENTENCE = WORDS.map((w) => w.text).join(' ')
const DIGITS = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9]
const FLAG = 'studyflow-welcome-shown'
const DURATION_MS = 2600 // the count takes about this long, longer only if the fonts are still loading
const MAX_WAIT_MS = 5000

/* Shown once each time a student signs in and enters StudyFlow: a counter in the corner and the sentence appearing word by word,
   then a glitch as the app appears. A tap, click or key press skips it. */
export default function WelcomeLoader() {
  const { user } = useAuth()
  const uid = user?.id ?? ''
  /* Decided as soon as the signed-in student is known (the sign-in info can arrive a moment after the page is drawn). */
  const [st, setSt] = useState({ uid: '', show: false })
  if (uid !== st.uid) {
    let seen = false
    try {
      seen = sessionStorage.getItem(FLAG) === uid
    } catch {
      /* private mode: show it */
    }
    setSt({ uid, show: uid !== '' && !seen })
  }
  const show = st.show
  const [percent, setPercent] = useState(0)
  const [reveal, setReveal] = useState(false)
  const tens = useRef<HTMLSpanElement>(null)
  const ones = useRef<HTMLSpanElement>(null)
  const done = useRef<() => void>(() => {})

  /* Forget the flag when the student signs out, so the next sign-in shows it again. */
  useEffect(() => {
    if (!supabase) return
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_OUT') {
        try {
          sessionStorage.removeItem(FLAG)
        } catch {
          /* private mode: nothing to forget */
        }
      }
    })
    return () => data.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!show) return
    try {
      sessionStorage.setItem(FLAG, uid)
    } catch {
      /* private mode: it may show again on reload */
    }
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    let fontsReady = false
    void (document.fonts?.ready ?? Promise.resolve()).then(() => (fontsReady = true), () => (fontsReady = true))

    const timers: number[] = []
    let raf = 0
    let finished = false
    const start = performance.now()
    let value = 0

    const finish = () => {
      if (finished) return
      finished = true
      cancelAnimationFrame(raf)
      setPercent(100)
      timers.push(
        window.setTimeout(() => setReveal(true), reduce ? 0 : 450),
        window.setTimeout(() => {
          document.body.style.overflow = prev
          setSt((x) => ({ ...x, show: false }))
        }, reduce ? 250 : 1450),
      )
    }
    done.current = finish

    const loop = (now: number) => {
      const t = now - start
      // Time-based target (eases out), held at 92% until the fonts are ready so the sentence never appears in a fallback font.
      let target = Math.min(1, t / DURATION_MS)
      target = 1 - Math.pow(1 - target, 2.2)
      const cap = fontsReady || t > MAX_WAIT_MS ? 100 : 92
      value = Math.min(cap, Math.max(value, target * 100))
      setPercent(Math.floor(value))
      if (tens.current) tens.current.style.transform = `translateY(${-Math.floor(value / 10)}em)`
      if (ones.current) ones.current.style.transform = `translateY(${-Math.floor(value % 10)}em)`
      if (value >= 99.9) return finish()
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)

    return () => {
      cancelAnimationFrame(raf)
      timers.forEach(window.clearTimeout)
      document.body.style.overflow = prev
    }
  }, [show, uid])

  if (!show) return null
  const fraction = percent / 100

  return (
    <div
      className={`wl${reveal ? ' wl-reveal' : ''}`}
      role="progressbar"
      aria-label={SENTENCE}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={percent}
      onClick={() => done.current()}
      onKeyDown={() => done.current()}
      tabIndex={0}
    >
      <div className="wl-veil" />
      <div className="wl-count" aria-hidden="true">
        {percent >= 100 ? (
          <span>100</span>
        ) : (
          <>
            <span className="wl-digit">
              <span ref={tens} className="wl-strip">
                {DIGITS.map((d) => <span key={d}>{d}</span>)}
              </span>
            </span>
            <span className="wl-digit">
              <span ref={ones} className="wl-strip">
                {DIGITS.map((d) => <span key={d}>{d}</span>)}
              </span>
            </span>
          </>
        )}
      </div>

      <div className="wl-center">
        <p className="wl-sentence" style={{ filter: `blur(${(1 - fraction) * 6}px)` }} aria-hidden="true">
          {WORDS.map((w, i) => {
            const opacity = Math.max(0, Math.min(1, (fraction - (i / WORDS.length) * 0.7) * 3))
            return (
              <span key={w.text} className="wl-word" style={{ opacity, ...(w.color ? { color: w.color, textShadow: `0 0 20px ${w.color}88` } : {}) }}>
                {w.text}
              </span>
            )
          })}
        </p>
        {[0, 1, 2, 3, 4].map((i) => (
          <p key={i} className={`wl-frag wl-frag-${i}`} aria-hidden="true">
            {WORDS.map((w) => (
              <span key={w.text} className="wl-word" style={w.color ? { color: w.color } : undefined}>{w.text}</span>
            ))}
          </p>
        ))}
      </div>
    </div>
  )
}