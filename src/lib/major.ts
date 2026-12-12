/* Which courses are "main subjects" (they get a folder up front) and which are minor ones such as Physical Education.
   Minor courses are not deleted: the semester page keeps them under "Other courses", so nothing is lost.
   To change what counts as minor, edit these two lists. */

const ANNA_MINOR =
  /physical education|\bNCC\b|\bNSS\b|\bNSO\b|\bYRC\b|life skills|heritage of|tamils and technology|foreign language|makerspace|induction|internship|self[- ]learning|skill development course|industry oriented course|re-engineering for innovation/i

const BDU_MINOR =
  /extension activit|gender studies|health\s*(&|and)\s*wellness|value education|disaster management|general studies for competitive|outside department|naan\s*mudhalvan|internship|physical education|\byoga\b|\bNCC\b|\bNSS\b/i

export function isMinorAnna(c: { title: string }): boolean {
  if (/project/i.test(c.title)) return false // Project Work and Mini Project are main courses with reports
  return ANNA_MINOR.test(c.title)
}

export function isMinorBdu(c: { t: string; g?: string; c: string }): boolean {
  // The general "Environmental Studies / Science" paper is minor, but a subject of an Environmental Science degree is not.
  if (/^\s*environmental (studies|science)\s*$/i.test(c.t)) return true
  return BDU_MINOR.test(c.t) || BDU_MINOR.test(c.g ?? '') || /^(extension|ave)/i.test(c.c)
}