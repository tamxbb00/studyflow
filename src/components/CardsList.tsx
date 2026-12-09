import { useState } from 'react'
import { useLang } from '../i18n/langContext'
import { addCards } from '../lib/cards'
import type { CardText } from '../lib/study'

/* Flashcards the AI made. The student reads them and saves them for revision. */
export default function CardsList({ cards, source }: { cards: CardText[]; source: string }) {
  const { t } = useLang()
  const [message, setMessage] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [done, setDone] = useState(false)

  async function save() {
    setSaving(true)
    const problem = await addCards(cards, source)
    setSaving(false)
    if (problem) setMessage(t('uploadFailed', { message: problem }))
    else {
      setDone(true)
      setMessage(t('cardsSaved'))
    }
  }

  return (
    <div className="space-y-3">
      <ul className="space-y-2">
        {cards.map((c, i) => (
          <li key={i} className="rounded-xl border border-line bg-glass2 px-3 py-2 text-sm">
            <p className="font-semibold">{c.front}</p>
            <p className="text-mute">{c.back}</p>
          </li>
        ))}
      </ul>
      {!done && (
        <button type="button" disabled={saving} onClick={() => void save()} className="btn rounded-xl border border-line bg-glass2 px-3 py-1.5 text-sm font-semibold text-ink disabled:opacity-50">
          {t('cardsSave', { count: String(cards.length) })}
        </button>
      )}
      {message && <p className="text-sm text-mute">{message}</p>}
    </div>
  )
}