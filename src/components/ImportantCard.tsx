import { Link } from 'react-router-dom'
import { useLang } from '../i18n/langContext'

/* A card on every subject page: opens the important questions of that subject, unit by unit. */
export default function ImportantCard({ subject, subjectKey }: { subject: string; subjectKey: string }) {
  const { lang } = useLang()
  const ta = lang === 'ta'
  return (
    <Link
      to={`/important?subject=${encodeURIComponent(subject.slice(0, 120))}&key=${encodeURIComponent(subjectKey.slice(0, 200))}`}
      className="btn block space-y-1 rounded-2xl border border-line bg-glass p-5 text-ink backdrop-blur-md"
    >
      <p className="text-lg font-bold">{ta ? 'முக்கிய கேள்விகள்' : 'Important questions'}</p>
      <p className="text-sm text-mute">{ta ? 'அலகு வாரியாக தேர்வில் அடிக்கடி வரும் கேள்விகள்; நீங்களும் சேர்க்கலாம்.' : 'Questions that keep coming in exams, unit by unit. Add yours and vote.'}</p>
    </Link>
  )
}