import { dayKey, streak, weekTotals, type FocusLog } from './focusLog'
import { percent } from './writingTools'

/* What the weekly report needs from the database. */
export type WeekData = {
  tasks: { day: string; done: boolean }[]
  writing: { score: number; marks: number; created_at: string }[]
  notes: { created_at: string }[]
}

export type WeekDay = { key: string; date: Date; minutes: number }
export type WeekReport = {
  days: WeekDay[] /* oldest first, today last */
  thisWeek: number
  lastWeek: number
  activeDays: number
  streak: number
  tasksDone: number
  tasksTotal: number
  answers: number
  averagePercent: number | null
  notes: number
}

const shift = (d: Date, days: number): Date => new Date(d.getFullYear(), d.getMonth(), d.getDate() + days)
const keyOf = (stamp: string): string => dayKey(new Date(stamp))

/* The last 7 days, including today. A day counts as a study day when the student used the timer,
   finished a task or wrote an answer that day. Pure, so it is easy to test. */
export function buildWeek(focus: FocusLog, data: WeekData, today: Date): WeekReport {
  const days: WeekDay[] = []
  for (let i = 6; i >= 0; i--) {
    const date = shift(today, -i)
    days.push({ key: dayKey(date), date, minutes: focus[dayKey(date)] ?? 0 })
  }
  const inWeek = new Set(days.map((d) => d.key))

  const activity: Record<string, number> = { ...focus }
  for (const t of data.tasks) if (t.done) activity[t.day] = (activity[t.day] ?? 0) + 1
  for (const w of data.writing) activity[keyOf(w.created_at)] = (activity[keyOf(w.created_at)] ?? 0) + 1

  const { thisWeek, lastWeek } = weekTotals(focus, today)
  const weekTasks = data.tasks.filter((t) => inWeek.has(t.day))
  const weekWriting = data.writing.filter((w) => inWeek.has(keyOf(w.created_at)))
  const scores = weekWriting.map((w) => Math.min(100, percent(w.score, w.marks)))

  return {
    days,
    thisWeek,
    lastWeek,
    activeDays: days.filter((d) => (activity[d.key] ?? 0) > 0).length,
    streak: streak(activity, today),
    tasksDone: weekTasks.filter((t) => t.done).length,
    tasksTotal: weekTasks.length,
    answers: weekWriting.length,
    averagePercent: scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null,
    notes: data.notes.filter((n) => inWeek.has(keyOf(n.created_at))).length,
  }
}