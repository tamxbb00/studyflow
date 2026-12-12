import { supabase } from './supabase'
import { report } from './toast'
import { dayKey } from './focusLog'
import type { CardText } from './study'

/* Days to wait after each correct review: a new card comes back after 1 day, then 3, 7, 14 and 30. */
export const INTERVALS = [1, 3, 7, 14, 30]
const LAST = INTERVALS.length - 1

const plus = (d: Date, days: number): Date => new Date(d.getFullYear(), d.getMonth(), d.getDate() + days)

/* The next stage and due date after a review. "Again" starts the card over. */
export function nextReview(stage: number, good: boolean, today: Date): { stage: number; due: string } {
  const next = good ? Math.min(stage + 1, LAST) : 0
  return { stage: next, due: dayKey(plus(today, INTERVALS[next])) }
}

export type CardRow = { id: string; front: string; back: string; source: string; stage: number; due: string }

/* Saves cards. They are first due tomorrow. Returns null when it worked, or an error message. */
export async function addCards(cards: CardText[], source: string): Promise<string | null> {
  if (!supabase) return 'Not signed in'
  const due = dayKey(plus(new Date(), INTERVALS[0]))
  const rows = cards.slice(0, 30).map((c) => ({ front: c.front.slice(0, 500), back: c.back.slice(0, 1000), source: source.slice(0, 120), stage: 0, due }))
  const { error } = await supabase.from('flashcards').insert(rows)
  return report(error ? error.message : null, 'cardsSaved')
}