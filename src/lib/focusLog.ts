/* The focus timer's record: minutes studied per day, kept on this device. Pure functions, so they are easy to test. */
export type FocusLog = Record<string, number>

const KEY = 'studyflow-focus'

export const dayKey = (d: Date): string => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const shift = (d: Date, days: number): Date => new Date(d.getFullYear(), d.getMonth(), d.getDate() + days)

export function loadLog(): FocusLog {
  try {
    const raw = JSON.parse(localStorage.getItem(KEY) ?? '{}') as unknown
    return raw && typeof raw === 'object' ? (raw as FocusLog) : {}
  } catch {
    return {}
  }
}

export function addMinutes(log: FocusLog, today: Date, minutes: number): FocusLog {
  const next = { ...log, [dayKey(today)]: (log[dayKey(today)] ?? 0) + minutes }
  try {
    localStorage.setItem(KEY, JSON.stringify(next))
  } catch {
    /* private mode: the record just will not be remembered */
  }
  return next
}

/* Days in a row with some study. Today not studied yet does not break the streak: it counts up to yesterday. */
export function streak(log: FocusLog, today: Date): number {
  let day = (log[dayKey(today)] ?? 0) > 0 ? today : shift(today, -1)
  let n = 0
  while ((log[dayKey(day)] ?? 0) > 0) {
    n++
    day = shift(day, -1)
  }
  return n
}

/* Minutes in the last 7 days, the 7 days before that, and how many of the last 7 days had study. */
export function weekTotals(log: FocusLog, today: Date): { thisWeek: number; lastWeek: number; activeDays: number } {
  let thisWeek = 0
  let lastWeek = 0
  let activeDays = 0
  for (let i = 0; i < 14; i++) {
    const m = log[dayKey(shift(today, -i))] ?? 0
    if (i < 7) {
      thisWeek += m
      if (m > 0) activeDays++
    } else lastWeek += m
  }
  return { thisWeek, lastWeek, activeDays }
}

/* True when the student has studied before but not for 2 or more days: show a gentle welcome back. */
export function isReturning(log: FocusLog, today: Date): boolean {
  if (Object.values(log).every((m) => m <= 0)) return false
  return (log[dayKey(today)] ?? 0) === 0 && (log[dayKey(shift(today, -1))] ?? 0) === 0
}