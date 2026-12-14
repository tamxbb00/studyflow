import { Link, Navigate, useParams } from 'react-router-dom'
import Reveal from '../components/Reveal'
import NotesFolder from '../components/NotesFolder'
import QuickLinks from '../components/QuickLinks'
import { isComputerRelated } from '../lib/computerSubjects'
import { useLang } from '../i18n/langContext'
import { useBdu } from '../lib/useBdu'

/* One allied subject: who takes it, plus a notes folder. */
export default function BduAllied() {
  const { t } = useLang()
  const { id = '' } = useParams()
  const data = useBdu()

  if (!data) return <p className="pt-6 text-center text-mute">{t('loading')}</p>
  const a = data.allied.find((x) => x.id === id)
  if (!a) return <Navigate to="/bdu" replace />

  return (
    <div className="mx-auto max-w-2xl space-y-5 pt-4">
      <Link to="/bdu" className="backlink text-sm text-mute hover:text-ink">← {t('backToProgrammes')}</Link>
      <Reveal type="fade-down">
        <h1 className="text-2xl font-bold">{a.name}</h1>
        <p className="text-sm text-mute">{t('alliedFor')}: {a.serves}</p>
        <p className="text-xs text-mute">{t('alliedNote')}</p>
      </Reveal>
      <NotesFolder key={a.id} section="bdu" subject={a.id} />
      <QuickLinks computer={isComputerRelated(a.name)} />
    </div>
  )
}