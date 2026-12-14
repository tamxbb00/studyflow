import { Link } from 'react-router-dom'
import { useLang } from '../i18n/langContext'
import { MCQ_TARGET } from '../lib/mcqProgress'
import { useMcqProgress } from '../lib/useMcqProgress'

/* A card shown on every subject page (school, Anna University, Bharathidasan). It opens the MCQ practice checker for that subject
   and shows how many of the 4 practice quizzes are done. */
export default function McqCard({ subject, subjectKey }: { subject: string; subjectKey: string }) {
  const { lang } = useLang()
  const { counts } = useMcqProgress()
  const ta = lang === 'ta'
  const done = Math.min(MCQ_TARGET, counts?.[subjectKey] ?? 0)
  return (
    <Link
      to={`/mcq?subject=${encodeURIComponent(subject.slice(0, 120))}&key=${encodeURIComponent(subjectKey.slice(0, 200))}`}
      className="btn block space-y-1 rounded-2xl border border-line bg-glass p-5 text-ink backdrop-blur-md"
    >
      <p className="text-lg font-bold">{ta ? 'MCQ பயிற்சி' : 'MCQ practice'}</p>
      <p className="text-sm text-mute">
        {ta ? 'இந்தப் பாடத்தின் பயிற்சி வினாடி வினா இணைப்பை ஒட்டி, காரணத்துடன் பதில்களைப் பாருங்கள்.' : 'Paste a practice quiz link for this subject and see answers with reasons.'}
      </p>
      {counts && (
        <p className="text-sm font-semibold">
          {done >= MCQ_TARGET ? '✓ ' : ''}
          {done} / {MCQ_TARGET} {ta ? 'முடிந்தது' : 'done'}
        </p>
      )}
    </Link>
  )
}