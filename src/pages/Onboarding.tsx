import { notify } from '../lib/toast'
import { useState, type ReactNode } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { supabase } from '../lib/supabase'
import { useAuth } from '../lib/authContext'
import { useProfile } from '../lib/useProfile'
import { useLang } from '../i18n/langContext'

/* The sign-up questions. Seven short screens, answers saved into profiles.answers.
   Every sentence is written twice here: English first, Tamil second. */

type Opt = { value: string; en: string; ta: string }

const LEVELS: Opt[] = [
  { value: '10', en: '10th Std (Tamil Nadu)', ta: '10-ஆம் வகுப்பு (தமிழ்நாடு)' },
  { value: '11', en: '11th Std (Tamil Nadu)', ta: '11-ஆம் வகுப்பு (தமிழ்நாடு)' },
  { value: '12', en: '12th Std (Tamil Nadu)', ta: '12-ஆம் வகுப்பு (தமிழ்நாடு)' },
  { value: 'anna', en: 'Anna University', ta: 'அண்ணா பல்கலைக்கழகம்' },
  { value: 'bdu', en: 'Bharathidasan University', ta: 'பாரதிதாசன் பல்கலைக்கழகம்' },
]
const MEDIUMS: Opt[] = [
  { value: 'tamil', en: 'Tamil medium', ta: 'தமிழ் வழி' },
  { value: 'english', en: 'English medium', ta: 'ஆங்கில வழி' },
]
const GROUPS: Opt[] = [
  { value: 'maths-bio', en: 'Maths + Biology', ta: 'கணிதம் + உயிரியல்' },
  { value: 'maths-cs', en: 'Maths + Computer Science', ta: 'கணிதம் + கணினி அறிவியல்' },
  { value: 'pure-science', en: 'Pure Science', ta: 'தூய அறிவியல்' },
  { value: 'commerce', en: 'Commerce', ta: 'வணிகவியல்' },
  { value: 'arts', en: 'Arts / Humanities', ta: 'கலை / மனிதவியல்' },
  { value: 'other', en: 'Other', ta: 'மற்றவை' },
]
const REGULATIONS: Opt[] = [
  { value: 'R2025', en: 'R-2025 (affiliated colleges, new regulation)', ta: 'R-2025 (இணைப்புக் கல்லூரிகள், புதிய ஒழுங்குமுறை)' },
  { value: 'R2021', en: 'R-2021 (affiliated colleges)', ta: 'R-2021 (இணைப்புக் கல்லூரிகள்)' },
  { value: 'R2023', en: 'R-2023 (university departments)', ta: 'R-2023 (பல்கலைக்கழகத் துறைகள்)' },
  { value: 'unsure', en: 'I am not sure', ta: 'எனக்குத் தெரியாது' },
]
const YEARS_4: Opt[] = [1, 2, 3, 4].map((n) => ({ value: String(n), en: `Year ${n}`, ta: `${n}-ஆம் ஆண்டு` }))
const YEARS_3: Opt[] = [1, 2, 3].map((n) => ({ value: String(n), en: `Year ${n}`, ta: `${n}-ஆம் ஆண்டு` }))
const YES_NO_UNSURE: Opt[] = [
  { value: 'yes', en: 'Yes', ta: 'ஆம்' },
  { value: 'no', en: 'No', ta: 'இல்லை' },
  { value: 'unsure', en: 'Not sure', ta: 'தெரியாது' },
]
const HOURS: Opt[] = [
  { value: '1', en: 'About 1 hour', ta: 'சுமார் 1 மணி நேரம்' },
  { value: '2', en: 'About 2 hours', ta: 'சுமார் 2 மணி நேரம்' },
  { value: '3', en: 'About 3 hours', ta: 'சுமார் 3 மணி நேரம்' },
  { value: '4+', en: '4 hours or more', ta: '4 மணி நேரம் அல்லது அதற்கு மேல்' },
]
const BEST_TIMES: Opt[] = [
  { value: 'morning', en: 'Morning', ta: 'காலை' },
  { value: 'afternoon', en: 'Afternoon', ta: 'மதியம்' },
  { value: 'evening', en: 'Evening', ta: 'மாலை' },
  { value: 'night', en: 'Night', ta: 'இரவு' },
]
const STYLES: Opt[] = [
  { value: 'read-write', en: 'Read and write notes', ta: 'படித்து எழுதுதல்' },
  { value: 'videos', en: 'Watch videos', ta: 'வீடியோ பார்த்தல்' },
  { value: 'practice', en: 'Practise questions', ta: 'கேள்விகள் பயிற்சி' },
]
const YES_NO: Opt[] = [
  { value: 'yes', en: 'Yes, under 18', ta: 'ஆம், 18 வயதுக்குக் கீழ்' },
  { value: 'no', en: 'No, 18 or older', ta: 'இல்லை, 18 அல்லது அதற்கு மேல்' },
]

type Answers = {
  level: string
  medium: string
  group: string
  regulation: string
  year: string
  department: string
  autonomous: string
  course: string
  startTime: string
  endTime: string
  wake: string
  sleep: string
  examName: string
  examDate: string
  hours: string
  bestTime: string
  hardSubjects: string
  styles: string[]
  under18: string
  guardian: boolean
  consent: boolean
}

const START: Answers = {
  level: '', medium: '', group: '', regulation: '', year: '', department: '', autonomous: '', course: '',
  startTime: '08:30', endTime: '16:00', wake: '06:00', sleep: '22:30',
  examName: '', examDate: '', hours: '', bestTime: '', hardSubjects: '', styles: [],
  under18: '', guardian: false, consent: false,
}

const TOTAL = 7
const inputClass = 'w-full rounded-xl border border-line bg-glass2 px-3 py-2 text-ink outline-none focus:border-ink'

function Choices({ options, value, onPick, lang }: {
  options: Opt[]
  value: string | string[]
  onPick: (v: string) => void
  lang: 'en' | 'ta'
}) {
  return (
    <div className="grid gap-2">
      {options.map((o) => {
        const on = Array.isArray(value) ? value.includes(o.value) : value === o.value
        return (
          <button
            key={o.value}
            type="button"
            onClick={() => onPick(o.value)}
            aria-pressed={on}
            className={`btn rounded-xl border px-4 py-3 text-left text-sm font-semibold text-ink backdrop-blur-md ${
              on ? 'border-ink bg-glass2' : 'border-line bg-glass'
            }`}
          >
            {on ? '✓ ' : ''}{o[lang]}
          </button>
        )
      })}
    </div>
  )
}

/* group = true for a set of buttons (a label must not wrap buttons); false for a single input. */
function Field({ label, group, children }: { label: string; group?: boolean; children: ReactNode }) {
  if (group) {
    return (
      <div role="group" aria-label={label} className="space-y-1">
        <span className="text-sm text-mute">{label}</span>
        {children}
      </div>
    )
  }
  return (
    <label className="block space-y-1">
      <span className="text-sm text-mute">{label}</span>
      {children}
    </label>
  )
}

export default function Onboarding() {
  const { lang, toggle } = useLang()
  const { user } = useAuth()
  const { profile, loading } = useProfile()
  const navigate = useNavigate()
  const [step, setStep] = useState(1)
  const [a, setA] = useState<Answers>(START)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const tx = (en: string, ta: string) => (lang === 'ta' ? ta : en)
  const set = <K extends keyof Answers>(key: K, value: Answers[K]) => setA((p) => ({ ...p, [key]: value }))

  if (loading) return <p className="pt-6 text-center text-mute">{tx('Loading...', 'ஏற்றுகிறது...')}</p>
  if (profile?.onboarding_done) return <Navigate to="/subjects" replace />

  const isSchool = a.level === '10' || a.level === '11' || a.level === '12'
  const isCollege = a.level === 'anna' || a.level === 'bdu'

  function canContinue(): boolean {
    switch (step) {
      case 1: return a.level !== ''
      case 2:
        if (a.level === '10') return a.medium !== ''
        if (a.level === '11' || a.level === '12') return a.medium !== '' && a.group !== ''
        if (a.level === 'anna') return a.regulation !== '' && a.year !== '' && a.department.trim() !== '' && a.autonomous !== ''
        return a.course.trim() !== '' && a.year !== ''
      case 3: return a.startTime !== '' && a.endTime !== ''
      case 4: return a.wake !== '' && a.sleep !== ''
      case 5: return true
      case 6: return a.hours !== '' && a.bestTime !== ''
      default: return a.under18 !== '' && a.consent && (a.under18 === 'no' || a.guardian)
    }
  }

  async function finish() {
    if (!supabase || !user) return
    setSaving(true)
    setError(null)
    const { error: saveError } = await supabase
      .from('profiles')
      .update({
        answers: { ...a, consent_at: new Date().toISOString() },
        language: lang,
        onboarding_done: true,
      })
      .eq('id', user.id)
    setSaving(false)
    if (saveError) {
      setError(saveError.message)
      notify('fail', 'failed', { message: saveError.message })
      return
    }
    notify('ok', 'saved')
    navigate('/subjects', { replace: true })
  }

  function toggleStyle(v: string) {
    set('styles', a.styles.includes(v) ? a.styles.filter((s) => s !== v) : [...a.styles, v])
  }

  const heading: Record<number, string> = {
    1: tx('What are you studying?', 'நீங்கள் என்ன படிக்கிறீர்கள்?'),
    2: tx('A few details', 'சில விவரங்கள்'),
    3: isCollege
      ? tx('Your college timings', 'உங்கள் கல்லூரி நேரம்')
      : tx('Your school timings', 'உங்கள் பள்ளி நேரம்'),
    4: tx('Your sleep routine', 'உங்கள் தூக்க வழக்கம்'),
    5: tx('Your next exam', 'உங்கள் அடுத்த தேர்வு'),
    6: tx('How you like to study', 'நீங்கள் எப்படிப் படிக்க விரும்புகிறீர்கள்'),
    7: tx('Almost done', 'கிட்டத்தட்ட முடிந்தது'),
  }

  return (
    <div className="mx-auto max-w-xl space-y-5 pt-4">
      <div>
        <p className="text-sm text-mute">{tx(`Step ${step} of ${TOTAL}`, `படி ${step} / ${TOTAL}`)}</p>
        <div className="mt-2 h-2 overflow-hidden rounded-full bg-glass2">
          <div className="h-full rounded-full bg-[var(--ink)] transition-all" style={{ width: `${(step / TOTAL) * 100}%` }} />
        </div>
      </div>

      <h1 className="text-2xl font-bold">{heading[step]}</h1>

      {step === 1 && <Choices lang={lang} options={LEVELS} value={a.level} onPick={(v) => set('level', v)} />}

      {step === 2 && (
        <div className="space-y-4">
          {isSchool && (
            <>
              {a.level !== '10' && (
                <Field group label={tx('Your group', 'உங்கள் குழு')}>
                  <Choices lang={lang} options={GROUPS} value={a.group} onPick={(v) => set('group', v)} />
                </Field>
              )}
              <Field group label={tx('Medium', 'பயிற்று மொழி')}>
                <Choices lang={lang} options={MEDIUMS} value={a.medium} onPick={(v) => set('medium', v)} />
              </Field>
            </>
          )}
          {a.level === 'anna' && (
            <>
              <Field group label={tx('Regulation', 'ஒழுங்குமுறை (Regulation)')}>
                <Choices lang={lang} options={REGULATIONS} value={a.regulation} onPick={(v) => set('regulation', v)} />
              </Field>
              <Field group label={tx('Year', 'ஆண்டு')}>
                <Choices lang={lang} options={YEARS_4} value={a.year} onPick={(v) => set('year', v)} />
              </Field>
              <Field label={tx('Department (for example CSE Cyber Security)', 'துறை (எ.கா. CSE Cyber Security)')}>
                <input className={inputClass} value={a.department} onChange={(e) => set('department', e.target.value)} />
              </Field>
              <Field group label={tx('Is your college autonomous?', 'உங்கள் கல்லூரி தன்னாட்சி பெற்றதா?')}>
                <Choices lang={lang} options={YES_NO_UNSURE} value={a.autonomous} onPick={(v) => set('autonomous', v)} />
              </Field>
            </>
          )}
          {a.level === 'bdu' && (
            <>
              <Field label={tx('Course (for example B.Sc Maths)', 'பாடப்பிரிவு (எ.கா. B.Sc Maths)')}>
                <input className={inputClass} value={a.course} onChange={(e) => set('course', e.target.value)} />
              </Field>
              <Field group label={tx('Year', 'ஆண்டு')}>
                <Choices lang={lang} options={YEARS_3} value={a.year} onPick={(v) => set('year', v)} />
              </Field>
            </>
          )}
        </div>
      )}

      {step === 3 && (
        <div className="grid grid-cols-2 gap-3">
          <Field label={tx('Starts at', 'தொடங்கும் நேரம்')}>
            <input type="time" className={inputClass} value={a.startTime} onChange={(e) => set('startTime', e.target.value)} />
          </Field>
          <Field label={tx('Ends at', 'முடியும் நேரம்')}>
            <input type="time" className={inputClass} value={a.endTime} onChange={(e) => set('endTime', e.target.value)} />
          </Field>
        </div>
      )}

      {step === 4 && (
        <div className="grid grid-cols-2 gap-3">
          <Field label={tx('Wake up at', 'எழும் நேரம்')}>
            <input type="time" className={inputClass} value={a.wake} onChange={(e) => set('wake', e.target.value)} />
          </Field>
          <Field label={tx('Sleep at', 'தூங்கும் நேரம்')}>
            <input type="time" className={inputClass} value={a.sleep} onChange={(e) => set('sleep', e.target.value)} />
          </Field>
        </div>
      )}

      {step === 5 && (
        <div className="space-y-3">
          <p className="text-sm text-mute">{tx('Optional. You can skip this.', 'விருப்பமானது. தவிர்க்கலாம்.')}</p>
          <Field label={tx('Exam name (for example Quarterly, Semester)', 'தேர்வு பெயர் (எ.கா. காலாண்டு, செமஸ்டர்)')}>
            <input className={inputClass} value={a.examName} onChange={(e) => set('examName', e.target.value)} />
          </Field>
          <Field label={tx('Exam start date', 'தேர்வு தொடங்கும் தேதி')}>
            <input type="date" className={inputClass} value={a.examDate} onChange={(e) => set('examDate', e.target.value)} />
          </Field>
        </div>
      )}

      {step === 6 && (
        <div className="space-y-4">
          <Field group label={tx('Study time you can give each day', 'ஒவ்வொரு நாளும் படிக்கக் கிடைக்கும் நேரம்')}>
            <Choices lang={lang} options={HOURS} value={a.hours} onPick={(v) => set('hours', v)} />
          </Field>
          <Field group label={tx('Best time for you to study', 'படிக்க உங்களுக்குச் சிறந்த நேரம்')}>
            <Choices lang={lang} options={BEST_TIMES} value={a.bestTime} onPick={(v) => set('bestTime', v)} />
          </Field>
          <Field group label={tx('How do you like to learn? (pick any)', 'எப்படிக் கற்க விரும்புகிறீர்கள்? (எத்தனையும் தேர்வு செய்யலாம்)')}>
            <Choices lang={lang} options={STYLES} value={a.styles} onPick={toggleStyle} />
          </Field>
          <Field label={tx('Subjects you find hard (optional)', 'கடினமாகத் தோன்றும் பாடங்கள் (விருப்பம்)')}>
            <input className={inputClass} value={a.hardSubjects} onChange={(e) => set('hardSubjects', e.target.value)} />
          </Field>
        </div>
      )}

      {step === 7 && (
        <div className="space-y-4">
          <Field group label={tx('App language', 'செயலி மொழி')}>
            <div className="grid grid-cols-2 gap-2">
              {(['en', 'ta'] as const).map((code) => (
                <button
                  key={code}
                  type="button"
                  onClick={() => lang !== code && toggle()}
                  aria-pressed={lang === code}
                  className={`btn rounded-xl border px-4 py-3 text-sm font-semibold text-ink ${
                    lang === code ? 'border-ink bg-glass2' : 'border-line bg-glass'
                  }`}
                >
                  {lang === code ? '✓ ' : ''}{code === 'en' ? 'English' : 'தமிழ்'}
                </button>
              ))}
            </div>
          </Field>
          <Field group label={tx('Are you under 18 years old?', 'உங்களுக்கு 18 வயதுக்குக் கீழா?')}>
            <Choices lang={lang} options={YES_NO} value={a.under18} onPick={(v) => set('under18', v)} />
          </Field>
          {a.under18 === 'yes' && (
            <label className="flex items-start gap-3 text-sm">
              <input type="checkbox" className="mt-1 h-4 w-4" checked={a.guardian} onChange={(e) => set('guardian', e.target.checked)} />
              <span>{tx('A parent or guardian knows I am using StudyFlow.', 'நான் StudyFlow பயன்படுத்துவது என் பெற்றோர் அல்லது பாதுகாவலருக்குத் தெரியும்.')}</span>
            </label>
          )}
          <label className="flex items-start gap-3 text-sm">
            <input type="checkbox" className="mt-1 h-4 w-4" checked={a.consent} onChange={(e) => set('consent', e.target.checked)} />
            <span>
              {tx(
                'I agree that StudyFlow saves these answers to make my study plan. No ads, and I can ask for them to be deleted.',
                'என் படிப்புத் திட்டத்தை உருவாக்க இந்த பதில்களை StudyFlow சேமிப்பதற்கு ஒப்புக்கொள்கிறேன். விளம்பரங்கள் இல்லை; அவற்றை நீக்கக் கேட்கலாம்.',
              )}
            </span>
          </label>
        </div>
      )}

      {error && <p className="text-sm text-red-400">{tx('Could not save: ', 'சேமிக்க முடியவில்லை: ')}{error}</p>}

      <div className="flex justify-between gap-3 pt-2">
        <button
          type="button"
          onClick={() => setStep((s) => s - 1)}
          disabled={step === 1 || saving}
          className="btn rounded-2xl border border-line bg-glass2 px-5 py-3 font-semibold text-ink disabled:opacity-40"
        >
          {tx('Back', 'பின்')}
        </button>
        {step < TOTAL ? (
          <button
            type="button"
            onClick={() => setStep((s) => s + 1)}
            disabled={!canContinue()}
            className="btn rounded-2xl border border-line bg-glass2 px-5 py-3 font-semibold text-ink disabled:opacity-40"
          >
            {step === 5 && a.examDate === '' ? tx('Skip', 'தவிர்') : tx('Next', 'அடுத்து')}
          </button>
        ) : (
          <button
            type="button"
            onClick={finish}
            disabled={!canContinue() || saving}
            className="btn rounded-2xl border border-line bg-glass2 px-5 py-3 font-semibold text-ink disabled:opacity-40"
          >
            {saving ? tx('Saving...', 'சேமிக்கிறது...') : tx('Finish', 'முடி')}
          </button>
        )}
      </div>
    </div>
  )
}