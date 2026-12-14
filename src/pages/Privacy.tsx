import { Link } from 'react-router-dom'
import Reveal from '../components/Reveal'
import { CONTACT_EMAIL } from '../data/site'
import { useLang } from '../i18n/langContext'
import type { Key } from '../i18n/translations'

const SECTIONS: { title: Key; body: Key[] }[] = [
  { title: 'privCollectTitle', body: ['privCollect1', 'privCollect2', 'privCollect3', 'privCollect4'] },
  { title: 'privUseTitle', body: ['privUse1', 'privUse2'] },
  { title: 'privAiTitle', body: ['privAi1', 'privAi2'] },
  { title: 'privKidsTitle', body: ['privKids1'] },
  { title: 'privControlTitle', body: ['privControl1', 'privControl2'] },
]

/* The privacy page. Plain words, because many students are under 18. */
export default function Privacy() {
  const { t } = useLang()
  return (
    <div className="mx-auto max-w-2xl space-y-5 pt-4">
      <Reveal type="fade-down">
        <h1 className="text-3xl font-bold">{t('privTitle')}</h1>
        <p className="mt-1 text-mute">{t('privIntro')}</p>
      </Reveal>
      {SECTIONS.map((s) => (
        <section key={s.title} className="space-y-2 rounded-2xl border border-line bg-glass p-5 backdrop-blur-md">
          <h2 className="text-lg font-bold">{t(s.title)}</h2>
          <ul className="list-disc space-y-1 pl-5 text-sm">
            {s.body.map((k) => <li key={k}>{t(k)}</li>)}
          </ul>
        </section>
      ))}
      {CONTACT_EMAIL && (
        <p className="text-sm">{t('privContact')} <a className="underline" href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a></p>
      )}
      <Link to="/account" className="backlink text-sm text-mute hover:text-ink">{t('privAccountLink')} →</Link>
    </div>
  )
}