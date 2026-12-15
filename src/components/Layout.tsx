import { useLayoutEffect, useRef, type ReactNode } from 'react'
import { NavLink, Outlet, Link } from 'react-router-dom'
import FluidBackground from './FluidBackground'
import ThemeToggle from './ThemeToggle'
import LanguageToggle from './LanguageToggle'
import UserMenu from './UserMenu'
import OfflineBanner from './OfflineBanner'
import SelectionAsk from './SelectionAsk'
import AskAiButton from './AskAiButton'
import WelcomeLoader from './WelcomeLoader'
import { useLang } from '../i18n/langContext'
import { useScanText } from '../lib/scanText'

const linkClass = ({ isActive }: { isActive: boolean }) =>
  `app-nav-item ${isActive ? 'font-semibold text-ink' : 'text-mute hover:text-ink'}`

/* Small line icons for the bottom bar. They use the text colour, so they follow the light and dark themes. */
function Icon({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  )
}
const HomeIcon = () => <Icon><path d="M3 11l9-8 9 8" /><path d="M5 10v10h14V10" /></Icon>
const DashIcon = () => <Icon><rect x="3" y="3" width="7.5" height="7.5" rx="1.5" /><rect x="13.5" y="3" width="7.5" height="7.5" rx="1.5" /><rect x="3" y="13.5" width="7.5" height="7.5" rx="1.5" /><rect x="13.5" y="13.5" width="7.5" height="7.5" rx="1.5" /></Icon>
const BookIcon = () => <Icon><path d="M4 5a2 2 0 012-2h13v16H6a2 2 0 00-2 2z" /><path d="M4 21V5" /><path d="M9 7h6" /></Icon>
const ScanIcon = () => <Icon><path d="M4 8V5a1 1 0 011-1h3M16 4h3a1 1 0 011 1v3M20 16v3a1 1 0 01-1 1h-3M8 20H5a1 1 0 01-1-1v-3" /><path d="M7 12h10" /></Icon>
const SearchIcon = () => <Icon><circle cx="11" cy="11" r="6.5" /><path d="M20 20l-4.2-4.2" /></Icon>

export default function Layout() {
  const { t } = useLang()
  const s = useScanText()
  const nav = useRef<HTMLElement>(null)

  /* Tell the CSS how tall the bottom bar really is (it changes with language, orientation and the home bar),
     so the floating Ask AI button always sits just above it. */
  useLayoutEffect(() => {
    const el = nav.current
    if (!el) return
    const root = document.documentElement
    const set = () => root.style.setProperty('--nav-h', `${el.offsetHeight}px`)
    set()
    const ro = new ResizeObserver(set)
    ro.observe(el)
    return () => {
      ro.disconnect()
      root.style.removeProperty('--nav-h')
    }
  }, [])

  return (
    <div className="relative flex min-h-dvh flex-col text-ink">
      <WelcomeLoader />
      <FluidBackground />

      <header className="app-header relative z-30 flex items-center justify-between gap-2 border-b border-line bg-glass backdrop-blur-md">
        <span className="shrink-0 text-base font-bold sm:text-lg">StudyFlow</span>
        <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
          <UserMenu />
          <LanguageToggle />
          <ThemeToggle />
        </div>
      </header>

      <OfflineBanner />
      <SelectionAsk />
      <AskAiButton />

      <main className="app-main relative z-10 flex-1">
        <Outlet />
        <p className="mt-8 text-center text-xs text-mute"><Link to="/privacy" className="backlink underline">{t('privTitle')}</Link></p>
      </main>

      <nav ref={nav} className="app-nav sticky bottom-0 z-30 flex border-t border-line bg-glass backdrop-blur-md" aria-label="Main">
        <NavLink to="/home" end className={linkClass}><HomeIcon /><span>{t('navHome')}</span></NavLink>
        <NavLink to="/dashboard" className={linkClass}><DashIcon /><span>{t('navDashboard')}</span></NavLink>
        <NavLink to="/subjects" className={linkClass}><BookIcon /><span>{t('navSubjects')}</span></NavLink>
        <NavLink to="/scan" className={linkClass}><ScanIcon /><span>{s('navScan')}</span></NavLink>
        <NavLink to="/search" className={linkClass}><SearchIcon /><span>{t('navSearch')}</span></NavLink>
      </nav>
    </div>
  )
}