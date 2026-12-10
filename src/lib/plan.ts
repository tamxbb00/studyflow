import { daysUntil } from './dates'

/* The smart timetable. It is built fresh from the sign-up answers every time the dashboard opens, so a missed day never leaves a stale plan:
   time that has already passed is skipped, and the rest of today is planned again. Pure functions, easy to test. */

export type PlanSubject = { name: string; match: string[] }
export type PlanInput = {
  now: Date
  wake: string
  sleep: string
  start: string // school or college starts
  end: string // school or college ends
  hours: string // '1' | '2' | '3' | '4+'
  bestTime: string // morning | afternoon | evening | night
  hard: string // the free text "subjects I find hard"
  subjects: PlanSubject[]
  dueCards: number
  travel?: string // minutes each way to school or college: '0' | '15' | ...
  tuitionDays?: string // week days with tuition, like "1,3,5" (0 = Sunday)
  tuitionStart?: string
  tuitionEnd?: string
  saturday?: string // 'school' when Saturday is a school or college day. Otherwise Saturday is a free day.
  examName?: string
  examDate?: string // YYYY-MM-DD
}
export type PlanBlock = { from: number; to: number; kind: 'study' | 'revise' | 'tuition'; subject?: string; hard?: boolean }
export type Plan = { blocks: PlanBlock[]; freeDay: boolean; budget: number; examSubject?: string; examDays: number | null }

const BANDS: Record<string, [number, number]> = { morning: [300, 660], afternoon: [660, 960], evening: [960, 1200], night: [1200, 1440] }
const BUDGET: Record<string, number> = { '1': 60, '2': 120, '3': 180, '4+': 240 }

export const toMin = (hhmm: string): number | null => {
  const m = /^(\d{1,2}):(\d{2})$/.exec(hhmm)
  return m ? Number(m[1]) * 60 + Number(m[2]) : null
}
export const fmt = (min: number): string => `${String(Math.floor(min / 60) % 24).padStart(2, '0')}:${String(min % 60).padStart(2, '0')}`

const dayOfYear = (d: Date): number => Math.floor((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(d.getFullYear(), 0, 0)) / 86400000)
const overlap = (a: [number, number], b: [number, number]): number => Math.max(0, Math.min(a[1], b[1]) - Math.max(a[0], b[0]))

/* "maths" should match "Mathematics". Two words match when one contains the other, or they start with the same 4 letters. */
function looseMatch(word: string, name: string): boolean {
  const w = word.toLowerCase()
  const n = name.toLowerCase()
  if (w.length >= 3 && (n.includes(w) || (n.length >= 3 && w.includes(n)))) return true
  return w.length >= 4 && n.split(/[^\p{L}\p{M}\p{N}]+/u).some((tok) => tok.length >= 4 && tok.slice(0, 4) === w.slice(0, 4))
}

/* The words in "subjects I find hard", split on commas, new lines and "and". */
function hardWords(text: string): string[] {
  return text.toLowerCase().split(/[,;\n/]+|\band\b/).map((w) => w.trim()).filter((w) => w.length >= 3)
}

/* Takes one blocked stretch out of the free windows. */
function subtract(windows: [number, number][], [a, b]: [number, number]): [number, number][] {
  return windows.flatMap(([x, y]): [number, number][] => {
    if (b <= x || a >= y) return [[x, y]]
    const parts: [number, number][] = []
    if (a > x) parts.push([x, a])
    if (b < y) parts.push([b, y])
    return parts
  })
}

export function buildPlan(input: PlanInput): Plan {
  const wake = toMin(input.wake) ?? 360
  const sleep = toMin(input.sleep) ?? 1350
  const start = toMin(input.start)
  const end = toMin(input.end)
  const travel = Math.max(0, Number(input.travel) || 0)
  const day = input.now.getDay()
  const saturdayClass = day === 6 && input.saturday === 'school'
  const freeDay = day === 0 || (day === 6 && !saturdayClass) || start === null || end === null || end <= start
  const nowMin = Math.ceil((input.now.getHours() * 60 + input.now.getMinutes()) / 5) * 5

  // Free windows: before school (leaving time for travel), after school (travel home and a rest), and the last hour before sleep is kept free.
  let raw: [number, number][] = freeDay
    ? [[wake + 60, 750], [840, sleep - 60]]
    : [[wake + 30, (start as number) - travel - 45], [(end as number) + travel + 45, sleep - 60]]

  // Tuition on this week day is fixed time: it is shown in the plan and nothing else is placed on top of it.
  const tuitionDays = (input.tuitionDays ?? '').split(',').map((d) => Number(d)).filter((d) => Number.isInteger(d))
  const tStart = toMin(input.tuitionStart ?? '')
  const tEnd = toMin(input.tuitionEnd ?? '')
  const blocks: PlanBlock[] = []
  if (tuitionDays.includes(day) && tStart !== null && tEnd !== null && tEnd > tStart) {
    raw = subtract(raw, [tStart - 20, tEnd + 20]) // 20 minutes each side to get there and back
    if (tEnd > nowMin) blocks.push({ from: tStart, to: tEnd, kind: 'tuition' })
  }
  const windows = raw
    .map(([a, b]) => [Math.max(a, nowMin), b] as [number, number])
    .filter(([a, b]) => b - a >= 30)

  // The closer the exam, the more time. Never more than 3 sessions a day, so the day stays calm: sessions get longer instead.
  const examDays = input.examDate ? daysUntil(input.examDate, input.now) : null
  const bonus = examDays === null || examDays < 0 ? 0 : examDays <= 7 ? 60 : examDays <= 14 ? 45 : examDays <= 30 ? 30 : 0
  const budget = (BUDGET[input.hours] ?? 120) + bonus
  const count = Math.max(1, Math.min(3, Math.round(budget / 45)))
  const length = Math.max(25, Math.min(examDays !== null && examDays >= 0 && examDays <= 7 ? 75 : 60, Math.floor(budget / count / 5) * 5))

  // Subjects: the ones the student finds hard come first, then the others. Each group is rotated by the day, so the plan changes from day to day.
  const words = hardWords(input.hard)
  const isHard = (s: PlanSubject) => words.some((w) => s.match.some((m) => looseMatch(w, m)))
  const spin = <T,>(list: T[]): T[] => (list.length ? list.map((_, i) => list[(i + dayOfYear(input.now)) % list.length]) : [])
  const exam = (input.examName ?? '').toLowerCase()
  const examWords = exam.split(/[^\p{L}\p{M}\p{N}]+/u).filter((w) => w.length >= 4)
  const isExam = (s: PlanSubject) => examDays !== null && examDays >= 0 && examWords.some((w) => s.match.some((m) => looseMatch(w, m)))
  const examFirst = input.subjects.filter(isExam)
  const order: PlanSubject[] = [
    ...examFirst,
    ...spin(input.subjects.filter((s) => isHard(s) && !isExam(s))),
    ...spin(input.subjects.filter((s) => !isHard(s) && !isExam(s))),
  ]

  // Best-time windows first.
  const band = BANDS[input.bestTime]
  const ranked = [...windows].sort((a, b) => (band ? overlap(b, band) - overlap(a, band) : 0) || a[0] - b[0])

  let studyLeft = count
  let reviseLeft = input.dueCards > 0
  let subjectIndex = 0
  for (const [wStart, wEnd] of ranked) {
    // Start inside the student's best time of day when this window reaches it, so a long free afternoon does not start too early.
    let at = band && overlap([wStart, wEnd], band) >= 25 ? Math.max(wStart, Math.ceil(band[0] / 5) * 5) : wStart
    while (at + 25 <= wEnd && (studyLeft > 0 || reviseLeft)) {
      if (reviseLeft) {
        const to = Math.min(at + 15, wEnd)
        blocks.push({ from: at, to, kind: 'revise' })
        reviseLeft = false
        at = to + 5
        continue
      }
      const to = Math.min(at + length, wEnd)
      if (to - at < 25) break
      const s = order[subjectIndex % Math.max(1, order.length)]
      blocks.push({ from: at, to, kind: 'study', subject: s?.name, hard: s ? isHard(s) || isExam(s) : false })
      subjectIndex++
      studyLeft--
      at = to + 10 // a 10-minute break
    }
  }
  return { blocks: blocks.sort((a, b) => a.from - b.from), freeDay, budget, examSubject: examFirst[0]?.name, examDays }
}