import { fmt, toMin } from './plan'

/* Same-day deadlines for tasks, as "HH:MM". */
export type TaskState = 'done' | 'none' | 'ok' | 'soon' | 'late'

export const nowMinutes = (d: Date): number => d.getHours() * 60 + d.getMinutes()

export function minutesLeft(deadline: string | null, now: Date): number | null {
  const at = deadline ? toMin(deadline) : null
  return at === null ? null : at - nowMinutes(now)
}

/* done, no deadline, plenty of time, under 30 minutes left, or the time has passed. */
export function taskState(done: boolean, deadline: string | null, now: Date): TaskState {
  if (done) return 'done'
  const left = minutesLeft(deadline, now)
  if (left === null) return 'none'
  return left <= 0 ? 'late' : left <= 30 ? 'soon' : 'ok'
}

/* A sensible default: about an hour from now, on a quarter hour, never later than 23:45. */
export function defaultDeadline(now: Date): string {
  const t = Math.ceil((nowMinutes(now) + 60) / 15) * 15
  return fmt(Math.min(t, 23 * 60 + 45))
}

/* "1 h 20 min" style numbers for the screen. */
export const hoursMinutes = (min: number): { h: number; m: number } => ({ h: Math.floor(min / 60), m: min % 60 })