import { daysUntil } from './dates'

/* The student's exam list (from a timetable photo) and the one typed by hand in plan settings. */
export type Exam = { name: string; date: string } // date is YYYY-MM-DD

export function examsOf(answers: Record<string, unknown>): Exam[] {
  const list = answers.exams
  if (!Array.isArray(list)) return []
  return list
    .filter((x): x is Exam => typeof x?.name === 'string' && typeof x?.date === 'string' && daysUntil(x.date) !== null)
    .sort((a, b) => a.date.localeCompare(b.date))
}

/* The exam to count down to: the nearest one that has not passed. When all have passed, the hand-typed one is kept. */
export function nextExam(answers: Record<string, unknown>, now = new Date()): { name: string; date: string } {
  const typed = { name: typeof answers.examName === 'string' ? answers.examName : '', date: typeof answers.examDate === 'string' ? answers.examDate : '' }
  const coming = [...examsOf(answers), typed]
    .filter((e) => (daysUntil(e.date, now) ?? -1) >= 0)
    .sort((a, b) => a.date.localeCompare(b.date))
  return coming[0] ?? typed
}

/* Adds new exams to the old list, without repeats, and drops the ones that have passed. */
export function mergeExams(old: Exam[], added: Exam[], now = new Date()): Exam[] {
  const seen = new Map<string, Exam>()
  for (const e of [...old, ...added]) {
    const name = e.name.trim().slice(0, 80)
    if (name && (daysUntil(e.date, now) ?? -1) >= 0) seen.set(`${e.date}|${name.toLowerCase()}`, { name, date: e.date })
  }
  return [...seen.values()].sort((a, b) => a.date.localeCompare(b.date)).slice(0, 30)
}