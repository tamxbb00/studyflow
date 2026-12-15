import { Link } from 'react-router-dom'
import FallingStars from '../components/FallingStars'
import SupportSection from '../components/SupportSection'
import Footer from '../components/Footer'
import { useLang } from '../i18n/langContext'
import '../Landing.css'

/* The contact page: only the contact section, opened from the Contact button on the home page. */
export default function Contact() {
  const { lang, toggle, t } = useLang()
  return (
    <main className="sf-landing sf-contact-page">
      <FallingStars />
      <header className="sf-nav">
        <Link to="/" className="sf-logo" aria-label="StudyFlow">
          <span>STUDY</span>
          <span>FLOW</span>
        </Link>
        <nav className="sf-nav-right" aria-label="Main">
          <Link to="/" className="sf-nav-link">{lang === 'ta' ? '← முகப்பு' : '← Back'}</Link>
          <button type="button" className="sf-lang" onClick={toggle}>{t('otherLanguage')}</button>
        </nav>
      </header>
      <div style={{ flex: '1 0 auto', position: 'relative', zIndex: 2 }}>
        <SupportSection />
      </div>
      <Footer />
    </main>
  )
}