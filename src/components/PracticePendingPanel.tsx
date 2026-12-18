import { useEffect } from 'react'
import { Link } from 'react-router-dom'
import { useLang } from '../i18n/langContext'
import { dayKey } from '../lib/focusLog'
import { usePendingPractice } from '../lib/practice'

const card = 'space-y-3 rounded-2xl border border-line bg-glass p-5 backdrop-blur-md'
const NOTE_KEY = 'studyflow-practice-notified'

/* Dashboard card: subjects that still have practice questions not ticked, with a daily reminder. */
export default function PracticePendingPanel() {
  const { lang } = useLang()
  const tx = (en: string, ta: string) => (lang === 'ta' ? ta : en)
  const { loading, subjects, total } = usePendingPractice()

  useEffect(() => {
    if (loading || total === 0 || typeof Notification === 'undefined' || Notification.permission !== 'granted') return
    const today = dayKey(new Date())
    try {
      if (localStorage.getItem(NOTE_KEY) === today) return
      localStorage.setItem(NOTE_KEY, today)
    } catch {
      return
    }
    const title = tx('Practice questions waiting', 'பயிற்சி கேள்விகள் காத்திருக்கின்றன')
    const options = { body: tx(`${total} questions not completed. Start with ${subjects[0].title}.`, `${total} கேள்விகள் முடியவில்லை. ${subjects[0].title} இல் தொடங்குங்கள்.`), icon: '/icon-192.png', tag: 'practice-daily' }
    void navigator.serviceWorker?.getRegistration().then((reg) => {
      if (reg) void reg.showNotification(title, options)
      else new Notification(title, options)
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loading, total])

  if (loading || total === 0) return null
  const link = (k: string, t: string) => `/important?subject=${encodeURIComponent(t)}&key=${encodeURIComponent(k)}&tab=practice`
  return (
    <section className={card} aria-label={tx('Practice questions', 'பயிற்சி கேள்விகள்')}>
      <h2 className="text-lg font-bold">{tx('Practice questions to complete', 'முடிக்க வேண்டிய பயிற்சி கேள்விகள்')} ({total})</h2>
      <ul className="space-y-1.5">
        {subjects.map((r) => (
          <li key={r.key}>
            <Link to={link(r.key, r.title)} className="btn flex items-center justify-between gap-3 rounded-xl border border-line bg-glass2 px-3 py-2 text-sm text-ink">
              <span className="min-w-0 truncate">{r.title}</span>
              <span className="shrink-0 text-xs font-semibold text-mute">{r.count} {tx('left', 'மீதம்')}</span>
            </Link>
          </li>
        ))}
      </ul>
    </section>
  )
}