import { useLang } from '../i18n/langContext'
import './SupportSection.css'

/* Contact details shown to people who might support the Google Play launch. Change them here. */
const NAME = 'Tamil Deepa Sudar'
const COMPANY = 'TAMX Wize Technologies'
const PHONE_SHOW = '+91 70926 26484'
const PHONE_DIGITS = '917092626484' // digits only, for wa.me and tel:
const EMAIL = 'tamxwizetechnologies@gmail.com'

const TEXT = {
  en: {
    eyebrow: 'Help us reach more students',
    title: 'Help launch StudyFlow on Google Play',
    body: 'StudyFlow is free and was built by a student. To publish it on the Google Play Store, Google charges a one-time developer registration fee. If you or your company would like to support or sponsor this, please get in touch. Every bit of help brings free study tools to more students.',
    contact: 'Contact',
    whatsapp: 'WhatsApp',
    chat: 'Chat now →',
    call: 'Call',
    email: 'Email',
    waMessage: 'Hi, I saw StudyFlow and I would like to help with the Google Play launch.',
    subject: 'Support the StudyFlow Google Play launch',
  },
  ta: {
    eyebrow: 'மேலும் மாணவர்களைச் சென்றடைய உதவுங்கள்',
    title: 'StudyFlow-ஐ Google Play-ல் வெளியிட உதவுங்கள்',
    body: 'StudyFlow இலவசமானது; ஒரு மாணவரால் உருவாக்கப்பட்டது. Google Play Store-ல் வெளியிட Google ஒருமுறை டெவலப்பர் பதிவுக் கட்டணம் வசூலிக்கிறது. நீங்கள் அல்லது உங்கள் நிறுவனம் ஆதரவு அல்லது நிதியுதவி செய்ய விரும்பினால் தொடர்பு கொள்ளுங்கள். உங்கள் ஒவ்வொரு உதவியும் இலவசக் கல்விக் கருவிகளை அதிக மாணவர்களிடம் கொண்டு சேர்க்கும்.',
    contact: 'தொடர்புக்கு',
    whatsapp: 'வாட்ஸ்அப்',
    chat: 'இப்போது பேசுங்கள் →',
    call: 'அழைக்க',
    email: 'மின்னஞ்சல்',
    waMessage: 'வணக்கம், StudyFlow பார்த்தேன். Google Play வெளியீட்டுக்கு உதவ விரும்புகிறேன்.',
    subject: 'StudyFlow Google Play வெளியீட்டுக்கு ஆதரவு',
  },
} as const

/* A request for help with the Google Play launch, with WhatsApp, call and email buttons. Shown at the end of the home page. */
export default function SupportSection() {
  const { lang } = useLang()
  const s = TEXT[lang === 'ta' ? 'ta' : 'en']
  return (
    <section id="contact" className="sp" aria-labelledby="sp-title">
      <div className="sp-card">
        <p className="sp-eyebrow">{s.eyebrow}</p>
        <h2 id="sp-title" className="sp-title">{s.title}</h2>
        <p className="sp-body">{s.body}</p>

        <p className="sp-who">
          <span className="sp-label">{s.contact}</span> {NAME} · {COMPANY}
        </p>

        <div className="sp-links">
          <a
            className="sp-link sp-wa"
            href={`https://wa.me/${PHONE_DIGITS}?text=${encodeURIComponent(s.waMessage)}`}
            target="_blank"
            rel="noopener noreferrer"
          >
            <span className="sp-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="currentColor"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z" /></svg>
            </span>
            <span className="sp-text">
              <span className="sp-label">{s.whatsapp}</span>
              <span className="sp-value">{PHONE_SHOW}</span>
            </span>
            <span className="sp-cta">{s.chat}</span>
          </a>

          <a className="sp-link" href={`tel:+${PHONE_DIGITS}`}>
            <span className="sp-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z" /></svg>
            </span>
            <span className="sp-text">
              <span className="sp-label">{s.call}</span>
              <span className="sp-value">{PHONE_SHOW}</span>
            </span>
          </a>

          <a className="sp-link" href={`mailto:${EMAIL}?subject=${encodeURIComponent(s.subject)}`}>
            <span className="sp-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 7l9 6 9-6" /></svg>
            </span>
            <span className="sp-text">
              <span className="sp-label">{s.email}</span>
              <span className="sp-value sp-email">{EMAIL}</span>
            </span>
          </a>
        </div>
      </div>
    </section>
  )
}