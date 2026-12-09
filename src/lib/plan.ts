/* Today's study plan, built from the sign-up answers. Pure functions, no screen code. */
export type PlanBlock = { start: string; end: string; kind: 'study' | 'revise'; subject: string | null; hard: boolean; count: number }
export type Plan = { schoolDay: boolean; blocks: PlanBlock[] }

const SESSION = 40 // minutes of study in one session
const BREAK = 10 // minutes of rest between sessions
const REVISE = 20 // minutes for flashcard revision

const BEST_RANGE: Record<string, [number, number]> = {
  morning: [5 * 60, 12 * 60],
  afternoon: [12 * 60, 17 * 60],
  evening: [17 * 60, 21 * 60],
  night: [21 * 60, 24 * 60],
}

function minutes(hhmm: string | undefined, fallback: number): number {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm ?? '')
  return m ? Number(m[1]) * 60 + Number(m[2]) : fallback
}

export function clock(min: number): string {
  const m = ((min % 1440) + 1440) % 1440
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
}

function budget(hours: string | undefined): number {
  if (hours === '4+') return 240
  const n = Number(hours)
  return n >= 1 && n <= 3 ? n * 60 : 120
}

/* Monday to Friday are school or college days. Saturday and Sunday are free days. */
export function buildPlan(answers: Record<string, string | undefined>, now: Date, dueCards: number): Plan {
  const schoolDay = now.getDay() >= 1 && now.getDay() <= 5
  const wake = minutes(answers.wake, 6 * 60)
  let sleep = minutes(answers.sleep, 22 * 60 + 30)
  if (sleep <= wake) sleep += 1440

  // Free time: after getting ready until winding down, minus school or college hours (and 30 minutes to rest after them).
  const from = wake + 45
  const to = sleep - 30
  const busy: [number, number][] = []
  if (schoolDay) busy.push([minutes(answers.startTime, 8 * 60 + 30) - 30, minutes(answers.endTime, 16 * 60) + 30])
  const free: [number, number][] = []
  let cursor = Math.max(from, now.getHours() * 60 + now.getMinutes() + 5) // time that has passed is skipped
  cursor = Math.ceil(cursor / 5) * 5
  for (const [b0, b1] of [...busy.sort((a, b) => a[0] - b[0]), [to, to] as [number, number]]) {
    if (b0 > cursor) free.push([cursor, Math.min(b0, to)])
    cursor = Math.max(cursor, b1)
  }

  // Cut the free time into sessions with a short break after each.
  const slots: [number, number][] = []
  for (const [a, b] of free) {
    let s = a
    while (b - s >= 20) {
      const e = Math.min(s + SESSION, b)
      slots.push([s, e])
      s = e + BREAK
    }
  }

  // Keep as many sessions as the daily hours allow, preferring the student's best time of day.
  const wanted = Math.min(slots.length, Math.ceil(budget(answers.hours) / SESSION))
  const range = BEST_RANGE[answers.bestTime ?? '']
  const inBest = (s: [number, number]) => !!range && s[0] >= range[0] && s[0] < range[1]
  const chosen = [...slots.filter(inBest), ...slots.filter((s) => !inBest(s))].slice(0, wanted).sort((a, b) => a[0] - b[0])

  const hard = (answers.hardSubjects ?? '').split(/[,;\n]/).map((x) => x.trim()).filter(Boolean)
  let h = 0
  const blocks: PlanBlock[] = chosen.map(([s, e], i) => {
    const last = i === chosen.length - 1
    if (last && dueCards > 0 && chosen.length > 1) {
      return { start: clock(s), end: clock(Math.min(e, s + REVISE)), kind: 'revise', subject: null, hard: false, count: dueCards }
    }
    const subject = h < hard.length ? hard[h++] : null
    return { start: clock(s), end: clock(e), kind: 'study', subject, hard: subject !== null, count: 0 }
  })
  if (blocks.length === 1 && dueCards > 0) {
    blocks[0] = { ...blocks[0], kind: 'revise', subject: null, hard: false, count: dueCards }
  }
  return { schoolDay, blocks }
}