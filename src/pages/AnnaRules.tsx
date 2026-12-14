import { Link } from 'react-router-dom'
import Reveal from '../components/Reveal'
import { useLang } from '../i18n/langContext'

const GRADES: [string, string, string][] = [
  ['91 – 100', 'S', '10'],
  ['81 – 90', 'A+', '9'],
  ['71 – 80', 'A', '8'],
  ['66 – 70', 'B+', '7'],
  ['61 – 65', 'B', '6.5'],
  ['56 – 60', 'C+', '6'],
  ['50 – 55', 'C', '5'],
  ['< 50', 'U', '0'],
]

const card = 'space-y-2 rounded-2xl border border-line bg-glass p-4 backdrop-blur-md'
const SOURCE = 'https://cac.annauniv.edu/aidetails/reg/R2025/ACADEMIC%20REGULATIONS%202025).pdf'

/* Exam rules from the Anna University Academic Regulations 2025 (affiliated colleges, B.E. / B.Tech.). */
export default function AnnaRules() {
  const { lang } = useLang()
  const tx = (en: string, ta: string) => (lang === 'ta' ? ta : en)

  const points: [string, string][] = [
    ['Attendance: at least 80% overall, averaged over all courses of the semester. Below 80% you are stopped from the end-semester exam (clause 11).', 'வருகை: அந்தப் பருவத்தின் அனைத்துப் பாடங்களின் சராசரியாகக் குறைந்தது 80%. 80%-க்குக் கீழ் இருந்தால் பருவத் தேர்வு எழுத முடியாது (பிரிவு 11).'],
    ['Medical cases: if you have 70% to 79%, a medical certificate given within 5 days of returning to class may be considered by the Head of the Institution. You also need at least 75% in each course.', 'மருத்துவக் காரணம்: 70% முதல் 79% இருந்தால், வகுப்புக்குத் திரும்பிய 5 நாட்களுக்குள் மருத்துவச் சான்றிதழ் கொடுத்தால் கல்லூரித் தலைவர் பரிசீலிக்கலாம். ஒவ்வொரு பாடத்திலும் குறைந்தது 75% தேவை.'],
    ['On-duty absence can count for at most 10% of working days.', 'ஆன்-டியூட்டி விடுப்பு அதிகபட்சம் 10% வேலை நாட்கள் வரை மட்டுமே.'],
    ['Arrears: your internal marks from the first attempt are kept. From the third attempt you pass with at least 50% in the end-semester exam alone.', 'அரியர்: முதல் முயற்சியின் உள்மதிப்பெண் அப்படியே இருக்கும். மூன்றாவது முயற்சியிலிருந்து பருவத் தேர்வில் மட்டும் குறைந்தது 50% எடுத்தால் தேர்ச்சி.'],
    ['Revaluation is not allowed for courses assessed only by continuous assessment, or for Skill Development courses.', 'தொடர் மதிப்பீடு மட்டும் உள்ள பாடங்களுக்கும் திறன் மேம்பாட்டுப் பாடங்களுக்கும் மறுமதிப்பீடு இல்லை.'],
    ['NCC / NSO / NSS / YRC is compulsory in the first year but carries no credits. Two Industry Oriented Courses and a 5-day induction programme are also required.', 'முதலாம் ஆண்டில் NCC / NSO / NSS / YRC கட்டாயம்; ஆனால் கிரெடிட் கிடையாது. இரண்டு தொழில்துறை சார்ந்த பாடங்களும் 5 நாள் தொடக்கப் பயிற்சியும் தேவை.'],
    ['Honours or Minor: 18 extra credits from the fifth semester. You need CGPA 7.0 or more in semesters 3 and 4 together and no first-semester arrears. You can choose only one of them.', 'ஹானர்ஸ் அல்லது மைனர்: ஐந்தாம் பருவத்திலிருந்து கூடுதலாக 18 கிரெடிட். 3 மற்றும் 4-ஆம் பருவங்களில் சேர்த்து CGPA 7.0 அல்லது அதற்கு மேல், முதல் பருவத்தில் அரியர் இல்லாமல் இருக்க வேண்டும். இரண்டில் ஒன்றை மட்டுமே தேர்வு செய்யலாம்.'],
    ['Time limit: 4 years (8 semesters) for regular entry, 3 years for lateral entry. Arrears can be cleared up to 7 years from the first semester (6 years for lateral entry).', 'கால வரம்பு: நேரடிச் சேர்க்கைக்கு 4 ஆண்டுகள் (8 பருவங்கள்); பக்கவாட்டுச் சேர்க்கைக்கு 3 ஆண்டுகள். அரியரை முதல் பருவத்திலிருந்து 7 ஆண்டுகளுக்குள் (பக்கவாட்டுச் சேர்க்கைக்கு 6) முடிக்கலாம்.'],
  ]

  const classes: [string, string][] = [
    [tx('First Class with Distinction', 'முதல் வகுப்பு (சிறப்புத் தேர்ச்சி)'), tx('CGPA 8.50 or more, all courses passed at the first attempt within 4 years, and never stopped from an exam.', 'CGPA 8.50 அல்லது அதற்கு மேல்; அனைத்துப் பாடங்களும் முதல் முயற்சியில் 4 ஆண்டுகளுக்குள் தேர்ச்சி; எந்தத் தேர்வும் தடுக்கப்படாமல் இருத்தல்.')],
    [tx('First Class', 'முதல் வகுப்பு'), tx('CGPA 6.50 or more, all courses passed within 4 years, and never stopped from an exam.', 'CGPA 6.50 அல்லது அதற்கு மேல்; அனைத்துப் பாடங்களும் 4 ஆண்டுகளுக்குள் தேர்ச்சி; எந்தத் தேர்வும் தடுக்கப்படாமல் இருத்தல்.')],
    [tx('Second Class', 'இரண்டாம் வகுப்பு'), tx('Passed within 4 years with CGPA below 6.50, or passed within the extended time limit.', '4 ஆண்டுகளுக்குள் CGPA 6.50-க்குக் கீழ் தேர்ச்சி, அல்லது நீட்டிக்கப்பட்ட காலத்துக்குள் தேர்ச்சி.')],
  ]

  return (
    <div className="mx-auto max-w-2xl space-y-5 pt-4">
      <Link to="/anna/r2025" className="backlink text-sm text-mute hover:text-ink">← {tx('Regulation 2025', 'ஒழுங்குமுறை 2025')}</Link>
      <Reveal type="fade-down">
        <h1 className="text-2xl font-bold">{tx('Exam rules and grading (R-2025)', 'தேர்வு விதிகளும் தரமும் (R-2025)')}</h1>
        <p className="text-sm text-mute">{tx('From the Anna University Academic Regulations 2025, affiliated colleges, B.E. / B.Tech.', 'அண்ணா பல்கலைக்கழக கல்வி விதிமுறைகள் 2025 (இணைப்புக் கல்லூரிகள், B.E. / B.Tech.) அடிப்படையில்.')}</p>
      </Reveal>

      <div className={card}>
        <p className="font-semibold">{tx('Marks and passing', 'மதிப்பெண்களும் தேர்ச்சியும்')}</p>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-mute">
              <tr>
                <th className="py-1 pr-3">{tx('Course type', 'பாட வகை')}</th>
                <th className="py-1 pr-3">{tx('Internal (CA)', 'உள்மதிப்பீடு (CA)')}</th>
                <th className="py-1">{tx('End semester (ESE)', 'பருவத் தேர்வு (ESE)')}</th>
              </tr>
            </thead>
            <tbody>
              <tr><td className="py-1 pr-3">{tx('Theory', 'கோட்பாடு')}</td><td className="pr-3">40%</td><td>60%</td></tr>
              <tr><td className="py-1 pr-3">{tx('Lab integrated theory', 'ஆய்வக இணைந்த கோட்பாடு')}</td><td className="pr-3">50%</td><td>50%</td></tr>
              <tr><td className="py-1 pr-3">{tx('Laboratory', 'ஆய்வகம்')}</td><td className="pr-3">60%</td><td>40%</td></tr>
            </tbody>
          </table>
        </div>
        <p className="text-sm">{tx('To pass: at least 45% in the end-semester exam and at least 50% in total.', 'தேர்ச்சிக்கு: பருவத் தேர்வில் குறைந்தது 45% மற்றும் மொத்தத்தில் குறைந்தது 50%.')}</p>
      </div>

      <div className={card}>
        <p className="font-semibold">{tx('Grades', 'தரங்கள்')}</p>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-mute">
              <tr>
                <th className="py-1 pr-3">{tx('Marks', 'மதிப்பெண்')}</th>
                <th className="py-1 pr-3">{tx('Grade', 'தரம்')}</th>
                <th className="py-1">{tx('Grade point', 'தரப் புள்ளி')}</th>
              </tr>
            </thead>
            <tbody>
              {GRADES.map(([m, g, p]) => (
                <tr key={g}><td className="py-1 pr-3">{m}</td><td className="pr-3">{g}</td><td>{p}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-mute">{tx('U means re-appear. SA means shortage of attendance and WC means withdrawal from the course; both carry 0 points.', 'U என்றால் மீண்டும் எழுத வேண்டும். SA என்றால் வருகைக் குறைவு; WC என்றால் பாடத்திலிருந்து விலகல்; இரண்டுக்கும் 0 புள்ளி.')}</p>
      </div>

      <div className={card}>
        <p className="font-semibold">{tx('GPA and CGPA', 'GPA மற்றும் CGPA')}</p>
        <p className="text-sm">{tx('GPA = sum of (credit × grade point) ÷ sum of credits, for one semester. CGPA uses the same formula over all semesters so far, to two decimals. Percentage = CGPA × 10.', 'GPA = ஒரு பருவத்தின் (கிரெடிட் × தரப் புள்ளி) கூட்டுத்தொகை ÷ கிரெடிட் கூட்டுத்தொகை. CGPA அதே சூத்திரத்தை இதுவரையிலான அனைத்துப் பருவங்களுக்கும் இரண்டு தசமம் வரை பயன்படுத்தும். சதவீதம் = CGPA × 10.')}</p>
      </div>

      <div className={card}>
        <p className="font-semibold">{tx('Degree class', 'பட்டத்தின் வகுப்பு')}</p>
        <ul className="space-y-2 text-sm">
          {classes.map(([k, v]) => (
            <li key={k}><strong>{k}:</strong> {v}</li>
          ))}
        </ul>
      </div>

      <div className={card}>
        <p className="font-semibold">{tx('Other important rules', 'மற்ற முக்கிய விதிகள்')}</p>
        <ul className="list-disc space-y-1 pl-5 text-sm">
          {points.map(([en, ta]) => <li key={en}>{tx(en, ta)}</li>)}
        </ul>
      </div>

      <div className="space-y-1">
        <a href={SOURCE} target="_blank" rel="noopener noreferrer" className="btn inline-block rounded-2xl border border-line bg-glass2 px-5 py-3 text-sm font-semibold text-ink">
          {tx('Official regulations PDF', 'அதிகாரப்பூர்வ விதிமுறைகள் PDF')} ↗
        </a>
        <p className="text-xs text-mute">{tx('Always check the official document for the final wording.', 'இறுதி வாசகத்துக்கு அதிகாரப்பூர்வ ஆவணத்தைப் பார்க்கவும்.')}</p>
      </div>
    </div>
  )
}