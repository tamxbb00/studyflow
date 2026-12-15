import { useState } from 'react'
import type { FormEvent } from 'react'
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
    eyebrow: 'Get in touch',
    heading: 'Contact.',
    title: 'Help launch StudyFlow on Google Play',
    body: 'StudyFlow is free and was built by a student. To publish it on the Google Play Store, Google charges a one-time developer registration fee. If you or your company would like to support or sponsor this, please get in touch. Every bit of help brings free study tools to more students.',
    whatsapp: 'WhatsApp',
    chat: 'Chat now →',
    call: 'Call',
    direct: 'Direct inquiries',
    open: 'Open to support',
    nameLabel: 'Your name',
    namePh: 'Your name',
    emailLabel: 'Your email',
    emailPh: 'your.email@example.com',
    msgLabel: 'Message',
    msgPh: 'Tell us how you would like to help StudyFlow reach more students...',
    send: 'Send message',
    doneTitle: 'Message ready!',
    doneBody: 'Thanks for reaching out! Your email app has been opened with your message pre-filled.',
    waMessage: 'Hi, I saw StudyFlow and I would like to help with the Google Play launch.',
    subject: 'Support the StudyFlow Google Play launch',
    from: 'From',
  },
  ta: {
    eyebrow: 'தொடர்பு கொள்ளுங்கள்',
    heading: 'தொடர்புக்கு.',
    title: 'StudyFlow-ஐ Google Play-ல் வெளியிட உதவுங்கள்',
    body: 'StudyFlow இலவசமானது; ஒரு மாணவரால் உருவாக்கப்பட்டது. Google Play Store-ல் வெளியிட Google ஒருமுறை டெவலப்பர் பதிவுக் கட்டணம் வசூலிக்கிறது. நீங்கள் அல்லது உங்கள் நிறுவனம் ஆதரவு அல்லது நிதியுதவி செய்ய விரும்பினால் தொடர்பு கொள்ளுங்கள். உங்கள் ஒவ்வொரு உதவியும் இலவசக் கல்விக் கருவிகளை அதிக மாணவர்களிடம் கொண்டு சேர்க்கும்.',
    whatsapp: 'வாட்ஸ்அப்',
    chat: 'இப்போது பேசுங்கள் →',
    call: 'அழைக்க',
    direct: 'நேரடி தொடர்பு',
    open: 'உதவ தயாராக உள்ளோம்',
    nameLabel: 'உங்கள் பெயர்',
    namePh: 'உங்கள் பெயர்',
    emailLabel: 'உங்கள் மின்னஞ்சல்',
    emailPh: 'your.email@example.com',
    msgLabel: 'செய்தி',
    msgPh: 'StudyFlow அதிக மாணவர்களைச் சென்றடைய எப்படி உதவ விரும்புகிறீர்கள் என்று எழுதுங்கள்...',
    send: 'செய்தி அனுப்பு',
    doneTitle: 'செய்தி தயார்!',
    doneBody: 'தொடர்பு கொண்டதற்கு நன்றி! உங்கள் செய்தியுடன் மின்னஞ்சல் செயலி திறக்கப்பட்டுள்ளது.',
    waMessage: 'வணக்கம், StudyFlow பார்த்தேன். Google Play வெளியீட்டுக்கு உதவ விரும்புகிறேன்.',
    subject: 'StudyFlow Google Play வெளியீட்டுக்கு ஆதரவு',
    from: 'அனுப்பியவர்',
  },
} as const

const WA_PATH =
  'M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z'

/* Contact section at the end of the home page: same layout as the TAMX Wize portfolio contact
   (title, WhatsApp card, Call card, then the message form), with the Google Play support request on top. */
export default function SupportSection() {
  const { lang } = useLang()
  const s = TEXT[lang === 'ta' ? 'ta' : 'en']
  const [submitted, setSubmitted] = useState(false)
  const [form, setForm] = useState({ name: '', email: '', message: '' })

  const onSubmit = (e: FormEvent) => {
    e.preventDefault()
    const body = `${s.from}: ${form.name} <${form.email}>\n\n${form.message}`
    window.location.href = `mailto:${EMAIL}?subject=${encodeURIComponent(`${s.subject} (${form.name})`)}&body=${encodeURIComponent(body)}`
    setSubmitted(true)
    window.setTimeout(() => {
      setSubmitted(false)
      setForm({ name: '', email: '', message: '' })
    }, 5000)
  }

  return (
    <section id="contact" className="sp" aria-labelledby="sp-title">
      <div className="sp-head">
        <span className="sp-eyebrow">
          <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinejoin="round">
            <path d="M12 2.8l2.8 5.9 6.4.8-4.7 4.4 1.2 6.4L12 17.2 6.3 20.3l1.2-6.4L2.8 9.5l6.4-.8L12 2.8z" />
          </svg>
          {s.eyebrow}
        </span>
        <h2 id="sp-title" className="sp-heading">{s.heading}</h2>
        <div className="sp-bar" />
        <p className="sp-ask">{s.title}</p>
        <p className="sp-body">{s.body}</p>
      </div>

      <div className="sp-wrap">
        <div className="sp-halo" aria-hidden="true" />

        <a
          className="sp-link sp-wa"
          href={`https://wa.me/${PHONE_DIGITS}?text=${encodeURIComponent(s.waMessage)}`}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={`${s.whatsapp}: ${NAME}`}
        >
          <span className="sp-icon" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="currentColor"><path d={WA_PATH} /></svg>
          </span>
          <span className="sp-text">
            <span className="sp-label">{s.whatsapp}</span>
            <span className="sp-value">{PHONE_SHOW}</span>
          </span>
          <span className="sp-cta">{s.chat}</span>
        </a>

        <a className="sp-link" href={`tel:+${PHONE_DIGITS}`}>
          <span className="sp-icon sp-icon-plain" aria-hidden="true">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z" /></svg>
          </span>
          <span className="sp-text">
            <span className="sp-label">{s.call}</span>
            <span className="sp-value">{PHONE_SHOW}</span>
          </span>
        </a>

        <div className="sp-card">
          {submitted ? (
            <div className="sp-done" role="status">
              <div className="sp-tick">✓</div>
              <h3>{s.doneTitle}</h3>
              <p>{s.doneBody}</p>
            </div>
          ) : (
            <form className="sp-form" onSubmit={onSubmit}>
              <div className="sp-direct">
                <div className="sp-direct-l">
                  <span className="sp-icon sp-icon-sm sp-icon-plain" aria-hidden="true">
                    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M3 7l9 6 9-6" /></svg>
                  </span>
                  <div>
                    <span className="sp-mini">{s.direct} · {COMPANY}</span>
                    <a className="sp-mail" href={`mailto:${EMAIL}?subject=${encodeURIComponent(s.subject)}`}>{EMAIL}</a>
                  </div>
                </div>
                <div className="sp-open"><i aria-hidden="true" />{s.open}</div>
              </div>

              <div className="sp-grid">
                <label className="sp-field">
                  <span className="sp-flabel">{s.nameLabel}</span>
                  <input
                    required
                    type="text"
                    autoComplete="name"
                    value={form.name}
                    onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                    placeholder={s.namePh}
                  />
                </label>
                <label className="sp-field">
                  <span className="sp-flabel">{s.emailLabel}</span>
                  <input
                    required
                    type="email"
                    autoComplete="email"
                    value={form.email}
                    onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                    placeholder={s.emailPh}
                  />
                </label>
              </div>

              <label className="sp-field">
                <span className="sp-flabel">{s.msgLabel}</span>
                <textarea
                  required
                  rows={5}
                  value={form.message}
                  onChange={(e) => setForm((f) => ({ ...f, message: e.target.value }))}
                  placeholder={s.msgPh}
                />
              </label>

              <button type="submit" className="sp-send">{s.send}</button>
            </form>
          )}
        </div>
      </div>
    </section>
  )
}