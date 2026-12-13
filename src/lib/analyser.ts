export type Topic = { topic: string; papers: number; marks: number[]; note: string }
export type Likely = { question: string; marks: number; why: string }
export type Analysis = { topics: Topic[]; likely: Likely[]; tips: string }

/* The AI server checks the shape already; this checks again so a damaged reply never breaks the page. */
export function parseAnalysis(text: string): Analysis | null {
  try {
    const r = JSON.parse(text) as Partial<Analysis>
    if (!Array.isArray(r.topics) || r.topics.length === 0) return null
    return { topics: r.topics, likely: Array.isArray(r.likely) ? r.likely : [], tips: typeof r.tips === 'string' ? r.tips : '' }
  } catch {
    return null
  }
}

const LIKELY_PAPER = /question|paper|qp|exam|pyq|previous|model|ques|arrear|semester/i
export const looksLikePaper = (fileName: string): boolean => LIKELY_PAPER.test(fileName)

/* Joins the papers into one text under the server's 12000-character limit, giving every paper an equal share. */
export function joinPapers(papers: { name: string; text: string }[]): string {
  const share = Math.max(500, Math.floor((11800 - papers.length * 40) / Math.max(1, papers.length)))
  return papers.map((p, i) => `=== PAPER ${i + 1} ===\n${p.text.replace(/\s+/g, ' ').trim().slice(0, share)}`).join('\n\n')
}