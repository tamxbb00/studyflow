import { supabase } from './supabase'

export type Excerpt = { id: string; name: string; text: string }

const SKIP = new Set(['what', 'which', 'when', 'where', 'why', 'how', 'does', 'this', 'that', 'with', 'from', 'about', 'explain', 'tell', 'give', 'define', 'difference', 'between', 'please', 'the', 'and', 'are', 'was', 'for', 'can', 'you'])
const EXCERPT_CHARS = 1500

/* The words of the question worth looking for in the notes. Letters, marks and digits only, so Tamil words work and nothing can break the search filter. */
export function keywords(question: string): string[] {
  const words = question.toLowerCase().match(/[\p{L}\p{M}\p{N}]{3,}/gu) ?? []
  return [...new Set(words.filter((w) => !SKIP.has(w)))].slice(0, 6)
}

/* Finds the best matching parts of the student's own notes for a question. At most 3 notes, 1500 characters each.
   Only these excerpts are sent to the AI, never whole files. */
export async function findExcerpts(question: string): Promise<Excerpt[]> {
  if (!supabase) return []
  const words = keywords(question)
  if (words.length === 0) return []
  const { data } = await supabase
    .from('notes')
    .select('id,file_name,content')
    .or(words.map((w) => `content.ilike."%${w}%"`).join(','))
    .limit(8)
  const scored = ((data ?? []) as { id: string; file_name: string; content: string | null }[])
    .filter((r) => r.content)
    .map((r) => {
      const low = (r.content ?? '').toLowerCase()
      let score = 0
      let first = -1
      for (const w of words) {
        const at = low.indexOf(w)
        if (at < 0) continue
        score += 1 + Math.min(low.split(w).length - 1, 5) * 0.2 // different words matter more than one word repeated
        if (first < 0 || at < first) first = at
      }
      return { r, score, first }
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
  return scored.map(({ r, first }) => {
    const from = Math.max(0, first - 300)
    return { id: r.id, name: r.file_name, text: (r.content ?? '').slice(from, from + EXCERPT_CHARS).replace(/\s+/g, ' ').trim() }
  })
}

/* The excerpts as one block for the AI, numbered [1], [2] so the answer can say where it came from. */
export function excerptBlock(list: Excerpt[]): string {
  return list.map((e, i) => `[${i + 1}] ${e.name}:\n${e.text}`).join('\n\n')
}