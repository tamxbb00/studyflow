import { useLang } from '../i18n/langContext'
import { useDraft } from '../lib/draft'
import { downloadPdf, latin, resumePdf, type Line } from '../lib/textPdf'

const field = 'w-full rounded-xl border border-line bg-glass2 px-3 py-2 text-sm text-ink outline-none focus:border-ink'
const button = 'btn rounded-xl border border-line bg-glass2 px-4 py-2 text-sm font-semibold text-ink disabled:opacity-50'

const SHORT = [
  ['name', 'Full name', 'முழுப் பெயர்'],
  ['phone', 'Phone', 'தொலைபேசி'],
  ['email', 'Email', 'மின்னஞ்சல்'],
  ['place', 'City', 'ஊர்'],
  ['links', 'LinkedIn / GitHub links', 'LinkedIn / GitHub இணைப்புகள்'],
] as const

const LONG = [
  ['objective', 'Objective', 'Career objective (2 lines)', 'நோக்கம் (2 வரிகள்)'],
  ['education', 'Education', 'Degree, college, year, CGPA (one per line)', 'பட்டம், கல்லூரி, ஆண்டு, CGPA (வரிக்கு ஒன்று)'],
  ['skills', 'Skills', 'Languages, tools, subjects', 'மொழிகள், கருவிகள், பாடங்கள்'],
  ['projects', 'Projects', 'Name, what you built, what you used', 'பெயர், என்ன செய்தீர்கள், என்ன பயன்படுத்தினீர்கள்'],
  ['experience', 'Internships', 'Internships or work, if any', 'இன்டர்ன்ஷிப் அல்லது வேலை (இருந்தால்)'],
  ['certificates', 'Certificates', 'Courses and certificates', 'படிப்புகள், சான்றிதழ்கள்'],
  ['achievements', 'Achievements', 'Contests, clubs, awards', 'போட்டிகள், குழுக்கள், விருதுகள்'],
] as const

type Key = (typeof SHORT)[number][0] | (typeof LONG)[number][0]
type Resume = Record<Key, string>

const empty = (): Resume => Object.fromEntries([...SHORT, ...LONG].map((f) => [f[0], ''])) as Resume

function resumeLines(r: Resume): Line[] {
  const contact = [r.phone, r.email, r.place].map((x) => x.trim()).filter(Boolean).join('  |  ')
  const lines: Line[] = [{ text: r.name.trim(), size: 20, bold: true }]
  if (contact) lines.push({ text: contact, size: 10 })
  if (r.links.trim()) lines.push({ text: r.links.trim(), size: 10 })
  for (const [key, heading] of LONG) {
    const body = r[key].trim()
    if (!body) continue
    lines.push({ text: heading.toUpperCase(), size: 12, bold: true, gap: 10, rule: true })
    body.split('\n').forEach((text, i) => lines.push({ text, size: 10.5, gap: i === 0 ? 4 : 0 }))
  }
  return lines
}

/* A simple one-column resume with real text in the PDF, so job sites can read it. */
export default function ResumeBuilder({ userId }: { userId: string }) {
  const { lang } = useLang()
  const tx = (en: string, ta: string) => (lang === 'ta' ? ta : en)
  const [resume, setResume] = useDraft<Resume>(`studyflow-resume:${userId}`, empty)
  const set = (key: Key, value: string) => setResume((r) => ({ ...r, [key]: value }))
  const lost = Object.values(resume).some((v) => latin(v.replace(/\n/g, ' ')).includes('?') && !v.includes('?'))

  function clear() {
    if (window.confirm(tx('Clear the whole resume from this device?', 'இந்தச் சாதனத்திலிருந்து ரெஸ்யூமை முழுமையாக அழிக்கவா?'))) setResume(empty())
  }

  return (
    <section className="space-y-3 rounded-2xl border border-line bg-glass p-5 backdrop-blur-md">
      <h2 className="text-lg font-bold">{tx('Resume builder', 'ரெஸ்யூம் உருவாக்கி')}</h2>
      <p className="text-xs text-mute">{tx('Write in English. It stays on this device only. On a shared computer, clear it when you finish.', 'ஆங்கிலத்தில் எழுதுங்கள். இந்தச் சாதனத்தில் மட்டுமே இருக்கும். பொதுக் கணினியில் முடிந்ததும் அழிக்கவும்.')}</p>
      {SHORT.map(([key, en, ta]) => (
        <input key={key} value={resume[key]} maxLength={200} onChange={(e) => set(key, e.target.value)} placeholder={tx(en, ta)} aria-label={tx(en, ta)} className={field} />
      ))}
      {LONG.map(([key, heading, en, ta]) => (
        <label key={key} className="block space-y-1">
          <span className="text-sm font-semibold">{heading}</span>
          <textarea value={resume[key]} rows={3} maxLength={2000} onChange={(e) => set(key, e.target.value)} placeholder={tx(en, ta)} className={field} />
        </label>
      ))}
      {lost && <p className="text-sm text-red-400">{tx('Tamil letters and emoji cannot go into this PDF; they will show as “?”.', 'தமிழ் எழுத்துகளும் எமோஜியும் இந்த PDF-இல் “?” ஆகத் தெரியும்.')}</p>}
      <div className="flex flex-wrap gap-2">
        <button type="button" disabled={!resume.name.trim()} onClick={() => downloadPdf(resumePdf(resumeLines(resume)), 'Resume.pdf')} className={button}>⬇ {tx('Download PDF', 'PDF பதிவிறக்கு')}</button>
        <button type="button" onClick={clear} className={button}>{tx('Clear', 'அழி')}</button>
      </div>
    </section>
  )
}