import { useState } from 'react'
import { Link } from 'react-router-dom'
import MicButton from '../components/MicButton'
import QuizRunner from '../components/QuizRunner'
import Reveal from '../components/Reveal'
import ResumeBuilder from '../components/ResumeBuilder'
import { useLang } from '../i18n/langContext'
import { askAi } from '../lib/askAi'
import { useAuth } from '../lib/authContext'
import { useDraft } from '../lib/draft'
import { parseQuiz, type Quiz } from '../lib/study'

const field = 'w-full rounded-xl border border-line bg-glass2 px-3 py-2 text-sm text-ink outline-none focus:border-ink'
const card = 'space-y-3 rounded-2xl border border-line bg-glass p-5 backdrop-blur-md'
const button = 'btn rounded-xl border border-line bg-glass2 px-4 py-2 text-sm font-semibold text-ink disabled:opacity-50'

type Tx = (en: string, ta: string) => string
type Lang = 'en' | 'ta'

const TOPICS: [string, string[]][] = [
  ['Quantitative aptitude', ['Percentages', 'Profit and loss', 'Time and work', 'Time, speed and distance', 'Ratio and proportion', 'Probability']],
  ['Logical reasoning', ['Number and letter series', 'Coding and decoding', 'Blood relations', 'Directions', 'Seating arrangement']],
  ['Verbal ability', ['Grammar and error spotting', 'Synonyms and antonyms', 'Reading comprehension']],
  ['Technical', ['Data structures and algorithms', 'DBMS and SQL', 'Operating systems', 'Computer networks', 'Object oriented programming', 'Cybersecurity basics']],
]

const QUESTIONS = [
  'Tell me about yourself.',
  'Why should we hire you?',
  'What are your strengths and weaknesses?',
  'Explain your final year or mini project.',
  'Tell me about a time you worked in a team.',
  'Where do you see yourself in five years?',
  'Why do you want to join our company?',
  'Do you have any questions for us?',
]

const STEPS: [string, string, string][] = [
  ['resume', 'One-page resume ready and checked by a senior or teacher', 'ஒரு பக்க ரெஸ்யூம் தயார்; மூத்தவர் அல்லது ஆசிரியர் சரிபார்த்தார்'],
  ['aptitude', 'Practise aptitude 30 minutes a day', 'தினமும் 30 நிமிடம் ஆப்டிட்யூட் பயிற்சி'],
  ['coding', 'Solve 2 coding problems a day', 'தினமும் 2 கோடிங் கணக்குகள்'],
  ['project', 'Explain your project in 2 minutes', 'உங்கள் திட்டத்தை 2 நிமிடத்தில் விளக்கப் பழகுங்கள்'],
  ['hr', 'Practise the common HR questions aloud', 'பொதுவான HR கேள்விகளைச் சத்தமாகப் பயிற்சி செய்யுங்கள்'],
  ['docs', 'Keep mark sheets, ID proof and photos ready', 'மதிப்பெண் பட்டியல், அடையாளச் சான்று, புகைப்படங்கள் தயார்'],
]

const LINKS: [string, string, string, string][] = [
  ['https://naanmudhalvan.tn.gov.in/', 'Naan Mudhalvan', 'Tamil Nadu government skill courses and internships', 'தமிழ்நாடு அரசின் திறன் பயிற்சிகள், இன்டர்ன்ஷிப்'],
  ['https://nats.education.gov.in/', 'NATS', 'Government apprenticeships for diploma and degree holders', 'டிப்ளமோ, பட்டதாரிகளுக்கு அரசு தொழிற்பயிற்சி'],
  ['https://internship.aicte-india.org/', 'AICTE Internship', 'Internships for college students', 'கல்லூரி மாணவர்களுக்கு இன்டர்ன்ஷிப்'],
  ['https://www.ncs.gov.in/', 'National Career Service', 'Government job portal', 'அரசு வேலைவாய்ப்புத் தளம்'],
  ['https://www.indiabix.com/', 'IndiaBIX', 'Aptitude questions', 'ஆப்டிட்யூட் கேள்விகள்'],
  ['https://www.geeksforgeeks.org/', 'GeeksforGeeks', 'Company questions and interview experiences', 'நிறுவனக் கேள்விகள், நேர்காணல் அனுபவங்கள்'],
  ['https://leetcode.com/', 'LeetCode', 'Coding practice', 'கோடிங் பயிற்சி'],
]

type Tab = 'aptitude' | 'interview' | 'resume' | 'plan'

/* Placement corner: aptitude practice, interview practice, a resume builder, and a checklist with useful sites. */
export default function Placement() {
  const { lang } = useLang()
  const { user } = useAuth()
  const tx: Tx = (en, ta) => (lang === 'ta' ? ta : en)
  const [tab, setTab] = useState<Tab>('aptitude')
  const tabs: [Tab, string][] = [
    ['aptitude', tx('Aptitude', 'ஆப்டிட்யூட்')],
    ['interview', tx('Interview', 'நேர்காணல்')],
    ['resume', tx('Resume', 'ரெஸ்யூம்')],
    ['plan', tx('Checklist', 'சரிபார்ப்புப் பட்டியல்')],
  ]

  return (
    <div className="mx-auto max-w-2xl space-y-5 pt-4">
      <Link to="/dashboard" className="backlink text-sm text-mute hover:text-ink">← {tx('Dashboard', 'டாஷ்போர்டு')}</Link>
      <Reveal type="fade-down">
        <h1 className="text-3xl font-bold">{tx('Placement corner', 'வேலைவாய்ப்புப் பகுதி')}</h1>
        <p className="mt-1 text-mute">{tx('Get ready for campus interviews.', 'கேம்பஸ் நேர்காணலுக்குத் தயாராகுங்கள்.')}</p>
      </Reveal>
      <div className="flex flex-wrap gap-2" role="group" aria-label={tx('Sections', 'பிரிவுகள்')}>
        {tabs.map(([id, label]) => (
          <button key={id} type="button" aria-pressed={tab === id} onClick={() => setTab(id)} className={`btn rounded-full border px-4 py-2 text-sm font-semibold text-ink ${tab === id ? 'border-ink bg-glass2' : 'border-line bg-glass'}`}>{label}</button>
        ))}
      </div>
      {/* hidden rather than removed, so a quiz or an answer is still there after looking at another tab */}
      <div hidden={tab !== 'aptitude'}><Aptitude tx={tx} lang={lang} /></div>
      <div hidden={tab !== 'interview'}><Interview tx={tx} lang={lang} /></div>
      {tab === 'resume' && user && <ResumeBuilder userId={user.id} />}
      {tab === 'plan' && user && <Checklist userId={user.id} tx={tx} />}
    </div>
  )
}

function Aptitude({ tx, lang }: { tx: Tx; lang: Lang }) {
  const [topic, setTopic] = useState('Percentages')
  const [quiz, setQuiz] = useState<{ quiz: Quiz; topic: string; n: number } | null>(null)
  const [busy, setBusy] = useState(false)

  async function make() {
    setBusy(true)
    const result = await askAi({
      task: 'quiz',
      text: `Campus placement practice. Topic: ${topic}. There is no note: write fresh questions on this topic from general knowledge, at the level of company placement tests. Work out every answer carefully.`,
      lang,
    })
    setBusy(false)
    if (!result.ok) return
    const parsed = parseQuiz(result.answer)
    if (parsed) setQuiz((old) => ({ quiz: parsed, topic, n: (old?.n ?? 0) + 1 }))
  }

  return (
    <section className={card}>
      <h2 className="text-lg font-bold">{tx('Aptitude practice', 'ஆப்டிட்யூட் பயிற்சி')}</h2>
      <select value={topic} onChange={(e) => setTopic(e.target.value)} aria-label={tx('Topic', 'தலைப்பு')} className={field}>
        {TOPICS.map(([group, list]) => (
          <optgroup key={group} label={group}>
            {list.map((x) => <option key={x} value={x}>{x}</option>)}
          </optgroup>
        ))}
      </select>
      <button type="button" disabled={busy} onClick={() => void make()} className={button}>{busy ? tx('Making questions...', 'கேள்விகள் தயாராகின்றன...') : tx('Make 5 questions', '5 கேள்விகள் உருவாக்கு')}</button>
      <p className="text-xs text-mute">{tx('AI writes these, so an answer can sometimes be wrong. Check the working. Each set uses one AI help.', 'இவற்றை AI எழுதுகிறது; சில நேரம் பதில் தவறாக இருக்கலாம். ஒவ்வொரு தொகுப்புக்கும் ஒரு AI உதவி பயன்படும்.')}</p>
      {quiz && <QuizRunner key={quiz.n} quiz={quiz.quiz} source={`Placement: ${quiz.topic}`} />}
    </section>
  )
}

type Review = { score: number; matched: string[]; missed: string[]; structure: string; model: string }

function Interview({ tx, lang }: { tx: Tx; lang: Lang }) {
  const [question, setQuestion] = useState(QUESTIONS[0])
  const [answer, setAnswer] = useState('')
  const [review, setReview] = useState<Review | null>(null)
  const [busy, setBusy] = useState(false)
  const [mic, setMic] = useState<string | null>(null)

  async function check() {
    setBusy(true)
    setReview(null)
    const result = await askAi({ task: 'review_answer', text: '', question: `Campus job interview question: ${question}`, answer, marks: 10, lang })
    setBusy(false)
    if (!result.ok) return
    try {
      setReview(JSON.parse(result.answer) as Review)
    } catch {
      /* the server only sends checked JSON */
    }
  }

  const list = (title: string, items: string[]) =>
    items.length > 0 && (
      <div>
        <p className="text-sm font-semibold">{title}</p>
        <ul className="list-disc pl-5 text-sm">{items.map((x, i) => <li key={i}>{x}</li>)}</ul>
      </div>
    )

  return (
    <section className={card}>
      <h2 className="text-lg font-bold">{tx('Interview practice', 'நேர்காணல் பயிற்சி')}</h2>
      <select value={question} onChange={(e) => { setQuestion(e.target.value); setAnswer(''); setReview(null) }} aria-label={tx('Question', 'கேள்வி')} className={field}>
        {QUESTIONS.map((q) => <option key={q} value={q}>{q}</option>)}
      </select>
      <div className="flex items-start gap-2">
        <textarea value={answer} onChange={(e) => setAnswer(e.target.value)} rows={6} maxLength={4000} placeholder={tx('Type or speak your answer', 'உங்கள் பதிலைத் தட்டச்சு செய்யவும் அல்லது பேசவும்')} aria-label={tx('Your answer', 'உங்கள் பதில்')} className={field} />
        <MicButton onText={(heard) => setAnswer((a) => (a ? `${a.trimEnd()} ${heard}` : heard).slice(0, 4000))} onMessage={setMic} />
      </div>
      {mic && <p className="text-xs text-mute">{mic}</p>}
      <button type="button" disabled={busy || answer.trim().length < 20} onClick={() => void check()} className={button}>{busy ? tx('Checking...', 'சரிபார்க்கிறது...') : tx('Get feedback', 'கருத்து பெறு')}</button>
      {review && (
        <div className="space-y-2" role="status">
          <p className="text-lg font-bold">{tx('Practice score', 'பயிற்சி மதிப்பெண்')}: {review.score} / 10</p>
          {list(tx('Good points', 'நல்ல அம்சங்கள்'), review.matched)}
          {list(tx('Add these', 'இவற்றைச் சேர்க்கவும்'), review.missed)}
          {review.structure && <p className="text-sm text-mute">{review.structure}</p>}
          <p className="text-sm font-semibold">{tx('A sample answer (say it in your own words, with your own facts)', 'மாதிரிப் பதில் (உங்கள் சொற்களில், உங்கள் உண்மைகளுடன் சொல்லுங்கள்)')}</p>
          <p className="whitespace-pre-wrap text-sm">{review.model}</p>
        </div>
      )}
    </section>
  )
}

function Checklist({ userId, tx }: { userId: string; tx: Tx }) {
  const [done, setDone] = useDraft<{ ids: string[] }>(`studyflow-placement:${userId}`, () => ({ ids: [] }))
  return (
    <div className="space-y-4">
      <section className={card}>
        <h2 className="text-lg font-bold">{tx('Checklist', 'சரிபார்ப்புப் பட்டியல்')} · {done.ids.length}/{STEPS.length}</h2>
        {STEPS.map(([id, en, ta]) => (
          <label key={id} className="flex items-start gap-2 text-sm">
            <input type="checkbox" className="mt-1" checked={done.ids.includes(id)} onChange={(e) => setDone({ ids: e.target.checked ? [...done.ids, id] : done.ids.filter((x) => x !== id) })} />
            <span>{tx(en, ta)}</span>
          </label>
        ))}
        <div className="flex flex-wrap gap-3 text-sm">
          <Link to="/coding" className="underline">{tx('Coding practice', 'கோடிங் பயிற்சி')}</Link>
          <Link to="/typing" className="underline">{tx('Typing practice', 'தட்டச்சுப் பயிற்சி')}</Link>
        </div>
      </section>
      <section className={card}>
        <h2 className="text-lg font-bold">{tx('Useful sites', 'பயனுள்ள தளங்கள்')}</h2>
        <ul className="space-y-2">
          {LINKS.map(([href, name, en, ta]) => (
            <li key={href} className="text-sm">
              <a href={href} target="_blank" rel="noopener noreferrer" className="font-semibold underline">{name} ↗</a>
              <span className="block text-mute">{tx(en, ta)}</span>
            </li>
          ))}
        </ul>
        <p className="text-sm font-semibold">⚠ {tx('A real job never asks you to pay money. Never share an OTP or bank details.', 'உண்மையான வேலைக்குப் பணம் கேட்கமாட்டார்கள். OTP அல்லது வங்கி விவரங்களைப் பகிர வேண்டாம்.')}</p>
      </section>
    </div>
  )
}