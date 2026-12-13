import { NavLink, Outlet } from 'react-router-dom'
import FluidBackground from './FluidBackground'
import ThemeToggle from './ThemeToggle'
import LanguageToggle from './LanguageToggle'
import UserMenu from './UserMenu'
import OfflineBanner from './OfflineBanner'
import SelectionAsk from './SelectionAsk'
import AskAiButton from './AskAiButton'
import Footer from './Footer'
import { Link } from 'react-router-dom'
import { useLang } from '../i18n/langContext'
import { useScanText } from '../lib/scanText'

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `flex-1 px-1 py-3 text-center text-xs transition-colors sm:text-sm ${
    isActive ? 'font-semibold text-ink' : 'text-mute hover:text-ink'
  }`

export default function Layout() {
  const { t } = useLang()
  const s = useScanText()

  return (
    <div className="relative flex min-h-screen flex-col text-ink">
      <FluidBackground />

      <header className="relative z-30 flex items-center justify-between border-b border-line bg-glass px-4 py-2 backdrop-blur-md">
        <span className="text-lg font-bold">StudyFlow</span>
        <div className="flex items-center gap-2">
          <UserMenu />
          <LanguageToggle />
          <ThemeToggle />
        </div>
      </header>

      <OfflineBanner />
      <SelectionAsk />
      <AskAiButton />

      <main className="relative z-10 flex-1 p-4">
        <Outlet />
        <p className="mt-8 text-center text-xs text-mute"><Link to="/privacy" className="underline">{t('privTitle')}</Link></p>
      </main>

      <Footer />

      <nav className="sticky bottom-0 z-10 flex border-t border-line bg-glass backdrop-blur-md">
        <NavLink to="/home" end className={linkClass}>{t('navHome')}</NavLink>
        <NavLink to="/dashboard" className={linkClass}>{t('navDashboard')}</NavLink>
        <NavLink to="/subjects" className={linkClass}>{t('navSubjects')}</NavLink>
        <NavLink to="/scan" className={linkClass}>{s('navScan')}</NavLink>
        <NavLink to="/search" className={linkClass}>{t('navSearch')}</NavLink>
      </nav>
    </div>
  )
}