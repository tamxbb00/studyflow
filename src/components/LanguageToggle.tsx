import { useLang } from '../i18n/langContext'

/* Shows the language you will switch TO, written in that language (தமிழ் / English). */
export default function LanguageToggle() {
  const { lang, toggle, t } = useLang()
  const other = lang === 'en' ? 'ta' : 'en'

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={t('switchLanguage')}
      title={t('switchLanguage')}
      className="btn h-11 rounded-full border border-line bg-glass2 px-3 text-sm sm:px-4 font-semibold text-ink backdrop-blur-md"
    >
      <span lang={other}>{t('otherLanguage')}</span>
    </button>
  )
}