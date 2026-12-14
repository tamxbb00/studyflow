import { useState } from 'react'
import { Link } from 'react-router-dom'
import Reveal from '../components/Reveal'
import { useLang } from '../i18n/langContext'
import { useDueCards } from '../lib/useDueCards'

const button = 'btn rounded-xl border border-line bg-glass2 px-4 py-2 text-sm font-semibold text-ink disabled:opacity-50'

/* Revision: the flashcards that are due today, one at a time. "I knew it" pushes a card further away, "Again" brings it back tomorrow. */
export default function Revise() {
  const { t } = useLang()
  const { cards, error, review, refresh } = useDueCards()
  const [index, setIndex] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [reviewed, setReviewed] = useState(0)
  const [busy, setBusy] = useState(false)

  const card = cards?.[index]

  async function answer(good: boolean) {
    if (!card) return
    setBusy(true)
    await review(card, good)
    setBusy(false)
    setReviewed((n) => n + 1)
    setFlipped(false)
    setIndex((i) => i + 1)
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5 pt-4">
      <Link to="/dashboard" className="backlink text-sm text-mute hover:text-ink">← {t('backToDashboard')}</Link>
      <Reveal type="fade-down">
        <h1 className="text-3xl font-bold">{t('reviseTitle')}</h1>
        <p className="mt-1 text-mute">{t('reviseHint')}</p>
      </Reveal>

      {error && <p className="text-sm text-red-400">{t('uploadFailed', { message: error })}</p>}
      {!cards && !error && <p className="text-sm text-mute">{t('loading')}</p>}

      {cards && !card && (
        <div className="space-y-3 rounded-2xl border border-line bg-glass p-5 backdrop-blur-md">
          <p className="font-semibold">{reviewed > 0 ? t('reviseDone', { count: String(reviewed) }) : t('reviseNone')}</p>
          <p className="text-sm text-mute">{t('reviseHowTo')}</p>
          <button type="button" onClick={() => { setIndex(0); setReviewed(0); refresh() }} className={button}>{t('reviseRefresh')}</button>
        </div>
      )}

      {card && (
        <div className="space-y-4 rounded-2xl border border-line bg-glass p-5 backdrop-blur-md">
          <p className="text-xs text-mute">{t('quizProgress', { n: String(index + 1), total: String(cards.length) })}{card.source ? ` · ${card.source}` : ''}</p>
          <p className="text-xl font-semibold">{card.front}</p>
          {flipped ? (
            <>
              <p className="rounded-xl border border-line bg-glass2 p-3">{card.back}</p>
              <div className="flex gap-2">
                <button type="button" disabled={busy} onClick={() => void answer(true)} className={button}>{t('reviseKnew')}</button>
                <button type="button" disabled={busy} onClick={() => void answer(false)} className={button}>{t('reviseAgain')}</button>
              </div>
            </>
          ) : (
            <button type="button" onClick={() => setFlipped(true)} className={button}>{t('reviseShow')}</button>
          )}
        </div>
      )}
    </div>
  )
}