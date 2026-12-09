/* Auto-sort: decides which of the student's folders a file belongs in.
   It compares the words in the file name and the file text with each folder's name and keywords.
   Nothing leaves the device: this runs in the browser. */

export type Candidate = { id: string; name: string; keywords: string }
export type Ranked = { id: string; name: string; score: number }

const STOP = new Set(
  'the and for with from that this are was were has have not you your into about notes note unit units chapter pdf page pages copy new final scan scanned img image jpg jpeg png docx pptx txt doc ppt study material materials class lecture'.split(' '),
)

/* Lower-case words of 3 or more letters (Tamil works too), with simple plurals removed. */
export function tokens(text: string): string[] {
  const out: string[] = []
  for (const raw of text.toLowerCase().normalize('NFC').split(/[^\p{L}\p{M}\p{N}]+/u)) {
    if (raw.length < 3 || /^\d+$/.test(raw) || STOP.has(raw)) continue
    out.push(raw.length > 4 && raw.endsWith('s') && !raw.endsWith('ss') ? raw.slice(0, -1) : raw)
  }
  return out
}

/* "physics" and "physical" share the stem "physic", so they count as a match. */
const stem = (w: string) => (w.length > 6 ? w.slice(0, 6) : w)

export function rankFolders(file: { name: string; text: string }, folders: Candidate[]): Ranked[] {
  const nameWords = new Set(tokens(file.name.replace(/\.[^.]+$/, '')).map(stem))
  const textCount = new Map<string, number>()
  for (const w of tokens(file.text)) textCount.set(stem(w), (textCount.get(stem(w)) ?? 0) + 1)

  const profiles = folders.map((f) => {
    const own = new Set(tokens(f.name).map(stem))
    const extra = new Set(tokens(f.keywords).map(stem))
    return { f, own, extra, all: new Set([...own, ...extra]) }
  })

  const df = new Map<string, number>()
  for (const p of profiles) for (const w of p.all) df.set(w, (df.get(w) ?? 0) + 1)

  const ranked = profiles.map((p) => {
    let score = 0
    for (const w of p.all) {
      const inName = nameWords.has(w) ? 3 : 0
      const inText = textCount.has(w) ? Math.min(3, 1 + Math.log(textCount.get(w) ?? 1)) : 0
      if (inName + inText === 0) continue
      const rarity = Math.log(1 + folders.length / (df.get(w) ?? 1))
      score += (p.own.has(w) ? 3 : 1) * rarity * (inName + inText)
    }
    return { id: p.f.id, name: p.f.name, score }
  })
  return ranked.sort((a, b) => b.score - a.score)
}

/* Sure enough to suggest one folder: a clear winner. Otherwise the student picks. */
export function isSure(ranked: Ranked[]): boolean {
  const [a, b] = ranked
  if (!a || a.score < 3) return false
  return !b || a.score >= 1.6 * b.score
}

/* After the student confirms a folder, the file's own words are added to that folder's keywords,
   so the next similar file is recognised. */
export function learnWords(file: { name: string; text: string }, folder: Candidate): string {
  const known = new Set([...tokens(folder.name), ...tokens(folder.keywords)].map(stem))
  const counts = new Map<string, number>()
  for (const w of tokens(file.name.replace(/\.[^.]+$/, ''))) counts.set(w, (counts.get(w) ?? 0) + 5)
  for (const w of tokens(file.text)) counts.set(w, (counts.get(w) ?? 0) + 1)
  return [...counts.entries()]
    .filter(([w, n]) => n >= 2 && !known.has(stem(w)))
    .sort((a, b) => b[1] - a[1])
    .slice(0, 12)
    .map(([w]) => w)
    .join(' ')
}

export const MAX_KEYWORDS = 5000

/* Adds words to the keyword list, keeping the newest words if it gets too long. */
export function addKeywords(existing: string, extra: string): string {
  if (!extra) return existing
  return `${existing} ${extra}`.trim().slice(-MAX_KEYWORDS)
}