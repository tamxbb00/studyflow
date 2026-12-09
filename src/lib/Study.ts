/* Quiz and flashcard shapes, and checkers for the JSON the AI returns (or that was saved earlier). */
export type QuizQ = { q: string; options: string[]; answer: number; why: string }
export type Quiz = { questions: QuizQ[] }
export type CardText = { front: string; back: string }

const str = (v: unknown): string => (typeof v === 'string' ? v.trim() : '')

function json(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    return null
  }
}

export function parseQuiz(text: string): Quiz | null {
  const list = (json(text) as { questions?: unknown } | null)?.questions
  if (!Array.isArray(list)) return null
  const questions = list
    .map((x: { q?: unknown; options?: unknown; answer?: unknown; why?: unknown }) => ({
      q: str(x?.q),
      options: Array.isArray(x?.options) ? x.options.map(str).filter(Boolean).slice(0, 4) : [],
      answer: Number(x?.answer),
      why: str(x?.why),
    }))
    .filter((x) => x.q && x.options.length >= 2 && Number.isInteger(x.answer) && x.answer >= 0 && x.answer < x.options.length)
  return questions.length > 0 ? { questions } : null
}

export function parseCards(text: string): CardText[] | null {
  const list = (json(text) as { cards?: unknown } | null)?.cards
  if (!Array.isArray(list)) return null
  const cards = list.map((x: { front?: unknown; back?: unknown }) => ({ front: str(x?.front), back: str(x?.back) })).filter((x) => x.front && x.back)
  return cards.length > 0 ? cards : null
}