import { Link } from 'react-router-dom'
import { useLang } from '../i18n/langContext'

/* One subject folder: its name, a short detail line, and "Empty" or the number of files inside. */
export default function FolderCard({ to, title, detail, count }: { to: string; title: string; detail?: string; count: number | null }) {
  const { lang } = useLang()
  const badge = count === null ? '' : count === 0 ? (lang === 'ta' ? 'காலி' : 'Empty') : lang === 'ta' ? `${count} கோப்பு` : `${count} file${count === 1 ? '' : 's'}`
  return (
    <Link to={to} className="btn flex items-center gap-3 rounded-xl border border-line bg-glass px-4 py-3 text-ink backdrop-blur-md">
      <span aria-hidden="true" className="text-xl">📁</span>
      <span className="min-w-0 flex-1">
        <span className="block break-words font-semibold">{title}</span>
        {detail && <span className="block text-xs text-mute">{detail}</span>}
      </span>
      {badge && <span className="shrink-0 rounded-full bg-glass2 px-2 py-0.5 text-xs font-semibold text-mute">{badge}</span>}
    </Link>
  )
}