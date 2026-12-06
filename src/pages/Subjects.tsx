import Reveal from '../components/Reveal'
import { useLang } from '../i18n/langContext'

export default function Subjects() {
  const { t } = useLang()

  return (
    <div className="mx-auto max-w-xl pt-6">
      <Reveal type="fade-down">
        <h1 className="text-3xl font-bold">{t('subjectsTitle')}</h1>
      </Reveal>
    </div>
  )
}