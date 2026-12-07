import { Link, Navigate, useParams } from 'react-router-dom'
import Reveal from '../components/Reveal'
import { useLang } from '../i18n/langContext'
import { SECTIONS } from '../data/sections'
import { SCHOOL_IDS } from '../data/tn'
import ClassPage from './ClassPage'

/* The dashboard cards open this page. School classes show their subjects; the two universities have their own pages. */
export default function Section() {
  const { t } = useLang()
  const { id } = useParams()
  const section = SECTIONS.find((s) => s.id === id)
  if (!section) return <Navigate to="/dashboard" replace />
  if (id === 'anna') return <Navigate to="/anna" replace />
  if (id === 'bdu') return <Navigate to="/bdu" replace />
  if (id && SCHOOL_IDS.includes(id)) return <ClassPage classId={id} />

  return (
    <div className="mx-auto max-w-xl space-y-4 pt-6">
      <Reveal type="fade-down">
        <h1 className="text-3xl font-bold">{t(section.title)}</h1>
        <p className="mt-1 text-mute">{t(section.subtitle)}</p>
      </Reveal>
      <div className="rounded-2xl border border-line bg-glass p-5 backdrop-blur-md">
        <p className="font-semibold">{t('comingSoonTitle')}</p>
        <p className="mt-1 text-sm text-mute">{t('comingSoonText')}</p>
      </div>
      <Link to="/dashboard" className="btn inline-block rounded-2xl border border-line bg-glass2 px-5 py-3 font-semibold text-ink">
        {t('backToDashboard')}
      </Link>
    </div>
  )
}