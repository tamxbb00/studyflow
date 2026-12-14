import { Link } from 'react-router-dom'
import Reveal from '../components/Reveal'
import { useLang } from '../i18n/langContext'
import type { Key } from '../i18n/translations'

const GRADES: [string, string, string][] = [
  ['90 +', '10', 'O'],
  ['80 – 89', '9', 'A+'],
  ['70 – 79', '8', 'A'],
  ['60 – 69', '7', 'B+'],
  ['50 – 59', '6', 'B'],
  ['40 – 49', '5', 'C'],
  ['< 40', '0', 'RA'],
]
const CLASSES: [string, string, Key][] = [
  ['9.00 +', 'O', 'classOutstanding'],
  ['8.00 – 8.99', 'A+', 'classExcellent'],
  ['7.00 – 7.99', 'A', 'classVeryGood'],
  ['6.00 – 6.99', 'B+', 'classGood'],
  ['5.00 – 5.99', 'B', 'classAboveAverage'],
  ['4.00 – 4.99', 'C', 'classAverage'],
  ['< 4.00', 'RA', 'classReappear'],
]
const POINTS: Key[] = ['rulePoint1', 'rulePoint2', 'rulePoint3', 'rulePoint4', 'rulePoint5', 'rulePoint6']

const card = 'space-y-2 rounded-2xl border border-line bg-glass p-4 backdrop-blur-md'

/* Exam rules from the Bharathidasan University UG Regulations (2026-2027 onwards). */
export default function BduRules() {
  const { t } = useLang()
  return (
    <div className="mx-auto max-w-2xl space-y-5 pt-4">
      <Link to="/bdu" className="backlink text-sm text-mute hover:text-ink">← {t('backToProgrammes')}</Link>
      <Reveal type="fade-down">
        <h1 className="text-2xl font-bold">{t('bduRulesTitle')}</h1>
        <p className="text-sm text-mute">{t('rulesSource')}</p>
      </Reveal>

      <div className={card}>
        <ul className="list-disc space-y-1 pl-5 text-sm">
          {POINTS.map((k) => <li key={k}>{t(k)}</li>)}
        </ul>
      </div>

      <div className={card}>
        <p className="font-semibold">{t('passMinTitle')}</p>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-mute">
              <tr><th className="py-1 pr-3">{t('paperType')}</th><th className="py-1 pr-3">{t('internalLabel')}</th><th className="py-1">{t('externalLabel')}</th></tr>
            </thead>
            <tbody>
              <tr><td className="py-1 pr-3">{t('paperTheory')}</td><td className="pr-3">12 / 30</td><td>28 / 70</td></tr>
              <tr><td className="py-1 pr-3">{t('paperPractical')}</td><td className="pr-3">16 / 40</td><td>24 / 60</td></tr>
              <tr><td className="py-1 pr-3">{t('paperProject')}</td><td className="pr-3">8 / 20</td><td>32 / 80</td></tr>
              <tr><td className="py-1 pr-3">{t('paperInternship')}</td><td className="pr-3">8 / 20</td><td>32 / 80</td></tr>
            </tbody>
          </table>
        </div>
      </div>

      <div className={card}>
        <p className="font-semibold">{t('gradingTitle')}</p>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-mute">
              <tr><th className="py-1 pr-3">{t('marksLabel')}</th><th className="py-1 pr-3">{t('gradePoint')}</th><th className="py-1">{t('gradeLabel')}</th></tr>
            </thead>
            <tbody>
              {GRADES.map(([m, g, l]) => (
                <tr key={l}><td className="py-1 pr-3">{m}</td><td className="pr-3">{g}</td><td>{l}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className={card}>
        <p className="font-semibold">{t('classTitle')}</p>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="text-mute">
              <tr><th className="py-1 pr-3">CGPA</th><th className="py-1 pr-3">{t('gradeLabel')}</th><th className="py-1">{t('classLabel')}</th></tr>
            </thead>
            <tbody>
              {CLASSES.map(([c, g, k]) => (
                <tr key={g}><td className="py-1 pr-3">{c}</td><td className="pr-3">{g}</td><td>{t(k)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}