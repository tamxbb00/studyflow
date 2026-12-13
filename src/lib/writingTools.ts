/* Small helpers for Writing practice. */
export const percent = (score: number, marks: number): number => (marks > 0 ? Math.round((score / marks) * 100) : 0)

export const clock = (s: number): string => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`

/* A rough length guide in words for each mark value. It is not an official rule. */
export const WORD_GUIDE: Record<number, [number, number]> = { 2: [30, 60], 5: [100, 150], 10: [250, 350], 13: [350, 500], 15: [450, 600] }

/* The unfinished answer is kept on this device, so it is not lost when the phone closes the page. */
export type Draft = { question: string; answer: string; marks: number; elapsed: number }

const key = (userId: string): string => `studyflow-writing-draft:${userId}`

export function loadDraft(userId: string): Draft | null {
  try {
    const d = JSON.parse(localStorage.getItem(key(userId)) ?? 'null') as Partial<Draft> | null
    if (!d || typeof d.question !== 'string' || typeof d.answer !== 'string') return null
    return { question: d.question, answer: d.answer, marks: WORD_GUIDE[Number(d.marks)] ? Number(d.marks) : 13, elapsed: Number(d.elapsed) || 0 }
  } catch {
    return null
  }
}

export function storeDraft(userId: string, draft: Draft | null): void {
  try {
    if (draft && (draft.question || draft.answer)) localStorage.setItem(key(userId), JSON.stringify(draft))
    else localStorage.removeItem(key(userId))
  } catch {
    /* private window or full storage: the page still works, only without the saved draft */
  }
}