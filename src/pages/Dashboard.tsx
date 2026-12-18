import { Link } from 'react-router-dom'
import Reveal from '../components/Reveal'
import { useLang } from '../i18n/langContext'
import { useProfile } from '../lib/useProfile'
import { SECTIONS } from '../data/sections'
import TodayPanel from '../components/TodayPanel'
import McqProgressPanel from '../components/McqProgressPanel'
import PracticePendingPanel from '../components/PracticePendingPanel'
import AssignmentsDue from '../components/AssignmentsDue'
import WeeklyCard from '../components/WeeklyCard'
import { useX } from '../i18n/extra'
import { useM } from '../i18n/more'
import { useNewCounts } from '../lib/groups'
import { useIsAdmin } from '../lib/admin'

export default function Dashboard() {
  const { t, lang } = useLang()
  const tx = (en: string, ta: string) => (lang === 'ta' ? ta : en)
  const x = useX()
  const m = useM()
  const { total: newFiles } = useNewCounts()
  const isAdmin = useIsAdmin()
  const { profile } = useProfile()
  const myLevel = profile?.answers?.level

  /* Only the student's own class shows at first. The other classes wait inside "Other classes" until the student opens it. */
  const isMine = (s: (typeof SECTIONS)[number]) => s.levelValue === undefined || !myLevel || s.levelValue === myLevel
  const shownSections = SECTIONS.filter(isMine)
  const otherSections = SECTIONS.filter((s) => !isMine(s))
  const renderSection = (s: (typeof SECTIONS)[number], i: number) => {
    const mine = s.levelValue !== undefined && s.levelValue === myLevel
    return (
      <Reveal key={s.id} type="fade-up" delay={i * 80}>
        <Link
          to={s.to}
          className={`btn block rounded-2xl border bg-glass p-5 text-ink backdrop-blur-md ${mine ? 'border-ink' : 'border-line'}`}
        >
          {mine && (
            <span className="mb-2 inline-block rounded-full bg-glass2 px-2 py-0.5 text-xs font-semibold">
              {t('yourClass')}
            </span>
          )}
          <p className="text-lg font-bold">{t(s.title)}</p>
          <p className="mt-1 text-sm text-mute">{t(s.subtitle)}</p>
        </Link>
      </Reveal>
    )
  }

  return (
    <div className="mx-auto max-w-3xl lg:max-w-5xl space-y-5 pt-4">
      <Reveal type="fade-down">
        <h1 className="text-3xl font-bold">{t('dashboardTitle')}</h1>
        <p className="mt-1 text-mute">{t('dashboardSub')}</p>
      </Reveal>

      <TodayPanel />
      <AssignmentsDue />
      <McqProgressPanel />
      <PracticePendingPanel />

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {shownSections.map((s, i) => renderSection(s, i))}
        <Reveal type="fade-up" delay={SECTIONS.length * 80}>
          <Link to="/tools" className="btn block rounded-2xl border border-line bg-glass p-5 text-ink backdrop-blur-md">
            <p className="text-lg font-bold">{t('dashToolsTitle')}</p>
            <p className="mt-1 text-sm text-mute">{t('dashToolsSub')}</p>
          </Link>
        </Reveal>
        <Reveal type="fade-up" delay={(SECTIONS.length + 1) * 80}>
          <Link to="/mcq" className="btn block rounded-2xl border border-line bg-glass p-5 text-ink backdrop-blur-md">
            <p className="text-lg font-bold">{lang === 'ta' ? 'MCQ பயிற்சி சரிபார்ப்பு' : 'MCQ practice checker'}</p>
            <p className="mt-1 text-sm text-mute">{lang === 'ta' ? 'பயிற்சி வினாடி வினா இணைப்பை ஒட்டி, காரணத்துடன் பதில்களைப் பாருங்கள்.' : 'Paste a practice quiz link and see answers with reasons.'}</p>
          </Link>
        </Reveal>
        <Reveal type="fade-up" delay={(SECTIONS.length + 1) * 80}>
          <Link to="/english" className="btn block rounded-2xl border border-line bg-glass p-5 text-ink backdrop-blur-md">
            <p className="text-lg font-bold">{lang === 'ta' ? 'ஆங்கிலப் பயிற்சி' : 'English practice'}</p>
            <p className="mt-1 text-sm text-mute">{lang === 'ta' ? 'கேட்டல், பேசுதல், எழுதுதல் பயிற்சி; கருத்துரையுடன்.' : 'Listening, speaking and writing practice with feedback.'}</p>
          </Link>
        </Reveal>
        <Reveal type="fade-up" delay={(SECTIONS.length + 1) * 80}>
          <Link to="/search" className="btn block rounded-2xl border border-line bg-glass p-5 text-ink backdrop-blur-md">
            <p className="text-lg font-bold">{t('dashSearchTitle')}</p>
            <p className="mt-1 text-sm text-mute">{t('dashSearchSub')}</p>
          </Link>
        </Reveal>
        <Reveal type="fade-up" delay={(SECTIONS.length + 2) * 80}>
          <Link to="/writing" className="btn block rounded-2xl border border-line bg-glass p-5 text-ink backdrop-blur-md">
            <p className="text-lg font-bold">{t('dashWriteTitle')}</p>
            <p className="mt-1 text-sm text-mute">{t('dashWriteSub')}</p>
          </Link>
        </Reveal>
        <Reveal type="fade-up" delay={(SECTIONS.length + 3) * 80}>
          <Link to="/chat" className="btn block rounded-2xl border border-line bg-glass p-5 text-ink backdrop-blur-md">
            <p className="text-lg font-bold">{t('dashChatTitle')}</p>
            <p className="mt-1 text-sm text-mute">{t('dashChatSub')}</p>
          </Link>
        </Reveal>
        <Reveal type="fade-up" delay={(SECTIONS.length + 5) * 80}>
          <Link to="/analyser" className="btn block rounded-2xl border border-line bg-glass p-5 text-ink backdrop-blur-md">
            <p className="text-lg font-bold">{x('dashAnalyserTitle')}</p>
            <p className="mt-1 text-sm text-mute">{x('dashAnalyserSub')}</p>
          </Link>
        </Reveal>
        <Reveal type="fade-up" delay={(SECTIONS.length + 6) * 80}>
          <Link to="/groups" className="btn block rounded-2xl border border-line bg-glass p-5 text-ink backdrop-blur-md">
            <p className="text-lg font-bold">{x('dashGroupsTitle')}{newFiles > 0 ? ` · ${m('mDashNew', { n: newFiles })}` : ''}</p>
            <p className="mt-1 text-sm text-mute">{x('dashGroupsSub')}</p>
          </Link>
        </Reveal>
        <Reveal type="fade-up" delay={(SECTIONS.length + 8) * 80}>
          <Link to="/vault" className="btn block rounded-2xl border border-line bg-glass p-5 text-ink backdrop-blur-md">
            <p className="text-lg font-bold">{m('mDashVaultTitle')}</p>
            <p className="mt-1 text-sm text-mute">{m('mDashVaultSub')}</p>
          </Link>
        </Reveal>
        <Reveal type="fade-up" delay={(SECTIONS.length + 9) * 80}>
          <Link to="/typing" className="btn block rounded-2xl border border-line bg-glass p-5 text-ink backdrop-blur-md">
            <p className="text-lg font-bold">{m('mDashTypeTitle')}</p>
            <p className="mt-1 text-sm text-mute">{m('mDashTypeSub')}</p>
          </Link>
        </Reveal>
        <Reveal type="fade-up" delay={(SECTIONS.length + 10) * 80}>
          <Link to="/coding" className="btn block rounded-2xl border border-line bg-glass p-5 text-ink backdrop-blur-md">
            <p className="text-lg font-bold">{m('mDashCodeTitle')}</p>
            <p className="mt-1 text-sm text-mute">{m('mDashCodeSub')}</p>
          </Link>
        </Reveal>
        <Reveal type="fade-up" delay={(SECTIONS.length + 11) * 80}>
          <Link to="/placement" className="btn block rounded-2xl border border-line bg-glass p-5 text-ink backdrop-blur-md">
            <p className="text-lg font-bold">{tx('Placement corner', 'வேலைவாய்ப்புப் பகுதி')}</p>
            <p className="mt-1 text-sm text-mute">{tx('Aptitude, interview practice and resume', 'ஆப்டிட்யூட், நேர்காணல் பயிற்சி, ரெஸ்யூம்')}</p>
          </Link>
        </Reveal>
        <Reveal type="fade-up" delay={(SECTIONS.length + 12) * 80}>
          <Link to="/offline" className="btn block rounded-2xl border border-line bg-glass p-5 text-ink backdrop-blur-md">
            <p className="text-lg font-bold">{tx('Offline notes', 'ஆஃப்லைன் குறிப்புகள்')}</p>
            <p className="mt-1 text-sm text-mute">{tx('Notes that open without internet', 'இணையம் இல்லாமல் திறக்கும் குறிப்புகள்')}</p>
          </Link>
        </Reveal>
        {isAdmin && (
          <Reveal type="fade-up" delay={(SECTIONS.length + 13) * 80}>
            <Link to="/admin" className="btn block rounded-2xl border border-line bg-glass p-5 text-ink backdrop-blur-md">
              <p className="text-lg font-bold">{m('aTitle')}</p>
              <p className="mt-1 text-sm text-mute">{m('aSub')}</p>
            </Link>
          </Reveal>
        )}
        <Reveal type="fade-up" delay={(SECTIONS.length + 4) * 80}>
          <WeeklyCard />
        </Reveal>
      </div>

      {otherSections.length > 0 && (
        <details className="rounded-2xl border border-line bg-glass p-4 backdrop-blur-md">
          <summary className="cursor-pointer text-sm font-semibold">{tx('Other classes · view or change', 'மற்ற வகுப்புகள் · பார்க்க அல்லது மாற்ற')}</summary>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{otherSections.map((s, i) => renderSection(s, i))}</div>
          <p className="mt-3 text-xs text-mute">
            {tx('To change your class for good, open ', 'உங்கள் வகுப்பை நிரந்தரமாக மாற்ற, திறக்கவும்: ')}
            <Link to="/account" className="font-semibold text-ink underline">{tx('Account', 'கணக்கு')}</Link>.
          </p>
        </details>
      )}
    </div>
  )
}