import { Link } from 'react-router-dom'
import { useLang } from '../i18n/langContext'
import { useX } from '../i18n/extra'
import { useM } from '../i18n/more'

const button = 'btn block rounded-xl border border-line bg-glass2 px-3 py-3 text-center text-sm font-semibold text-ink'

/* Shortcut buttons shown on every subject and course page. They only open the matching page.
   Typing practice and Coding workouts are added when the subject is about computers. */
export default function QuickLinks({ computer = false }: { computer?: boolean }) {
  const { t, lang } = useLang()
  const x = useX()
  const m = useM()
  const tx = (en: string, ta: string) => (lang === 'ta' ? ta : en)

  const links: [string, string][] = [
    ['/search', t('dashSearchTitle')],
    ['/chat', t('dashChatTitle')],
    ['/analyser', x('dashAnalyserTitle')],
    ['/writing', t('dashWriteTitle')],
    ['/offline', tx('Offline notes', 'ஆஃப்லைன் குறிப்புகள்')],
    ['/weekly', t('weeklyDashTitle')],
    ...(computer
      ? ([
          ['/typing', m('mDashTypeTitle')],
          ['/coding', m('mDashCodeTitle')],
        ] as [string, string][])
      : []),
  ]

  return (
    <section className="space-y-3 rounded-2xl border border-line bg-glass p-5 backdrop-blur-md" aria-label={tx('Quick links', 'விரைவு இணைப்புகள்')}>
      <h2 className="text-lg font-bold">{tx('Quick links', 'விரைவு இணைப்புகள்')}</h2>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
        {links.map(([to, label]) => (
          <Link key={to} to={to} className={button}>
            {label}
          </Link>
        ))}
      </div>
    </section>
  )
}