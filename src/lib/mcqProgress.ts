/* MCQ practice goal: every main subject gets this many practice quizzes. */
export const MCQ_TARGET = 4

/* Courses that do not need MCQ practice: physical education, NCC/NSS, makerspace and other activity courses.
   Heritage of Tamils and English DO count. To change the list, edit this line. */
const NO_MCQ = /physical education|\bNCC\b|\bNSS\b|\bNSO\b|\bYRC\b|life skills|makerspace|induction|internship|self[- ]learning|extension activit|\byoga\b/i

export function needsMcq(title: string): boolean {
  return !NO_MCQ.test(title)
}

/* A short fingerprint of a quiz (its link, or its pasted text), so checking the same quiz again does not count twice. */
export function quizKey(input: string): string {
  const s = input.trim().replace(/[?#].*$/, '').toLowerCase().slice(0, 4000)
  let h1 = 5381
  let h2 = 52711
  for (let i = 0; i < s.length; i++) {
    h1 = (h1 * 33) ^ s.charCodeAt(i)
    h2 = (h2 * 31 + s.charCodeAt(i)) | 0
  }
  return `${(h1 >>> 0).toString(36)}${(h2 >>> 0).toString(36)}${s.length.toString(36)}`
}