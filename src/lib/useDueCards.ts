import { useCallback, useEffect, useState } from 'react'
import { supabase } from './supabase'
import { useAuth } from './authContext'
import { dayKey } from './focusLog'
import { nextReview, type CardRow } from './cards'

/* The flashcards that are due for revision today (or overdue). */
export function useDueCards() {
  const { user } = useAuth()
  const [cards, setCards] = useState<CardRow[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [tick, setTick] = useState(0)
  const today = dayKey(new Date())

  useEffect(() => {
    if (!supabase || !user) return
    const client = supabase
    let cancelled = false
    async function load() {
      const { data, error: e } = await client.from('flashcards').select('id,front,back,source,stage,due').lte('due', today).order('due').limit(50)
      if (cancelled) return
      if (e) setError(e.message)
      else {
        setCards(data as CardRow[])
        setError(null)
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [user, tick, today])

  const refresh = useCallback(() => setTick((n) => n + 1), [])

  async function review(card: CardRow, good: boolean): Promise<void> {
    if (!supabase) return
    const next = nextReview(card.stage, good, new Date())
    await supabase.from('flashcards').update(next).eq('id', card.id)
  }

  return { cards, error, review, refresh }
}