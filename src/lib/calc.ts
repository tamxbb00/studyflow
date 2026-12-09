/* CGPA and attendance maths. Pure functions. */
export type Scale = 'anna' | 'bdu'

export const GRADES: Record<Scale, [string, number][]> = {
  // Anna University Regulations 2025 (Table 13): S, A+, A, B+, B, C+, C and U (fail).
  anna: [['S', 10], ['A+', 9], ['A', 8], ['B+', 7], ['B', 6.5], ['C+', 6], ['C', 5], ['U', 0]],
  bdu: [['O', 10], ['A+', 9], ['A', 8], ['B+', 7], ['B', 6], ['C', 5], ['RA', 0]],
}

/* Grade point average: sum of (credits x grade point) divided by sum of credits. Rows without credits are ignored. */
export function gpa(rows: { credits: number; point: number }[]): number | null {
  const valid = rows.filter((r) => r.credits > 0)
  const total = valid.reduce((s, r) => s + r.credits, 0)
  if (total === 0) return null
  return valid.reduce((s, r) => s + r.credits * r.point, 0) / total
}

/* The average grade point needed in the remaining credits to reach a target CGPA. */
export function neededAverage(current: number, creditsDone: number, creditsLeft: number, target: number): number | null {
  if (creditsLeft <= 0) return null
  return (target * (creditsDone + creditsLeft) - current * creditsDone) / creditsLeft
}

export type Attendance = { percent: number; canMiss: number; mustAttend: number }

/* With `held` classes so far and `attended` of them attended, how many can still be missed, or must be attended in a row, to reach `required` percent. */
export function attendance(held: number, attended: number, required = 75): Attendance | null {
  if (held <= 0 || attended < 0 || attended > held) return null
  const r = required / 100
  const percent = (attended / held) * 100
  const canMiss = Math.max(0, Math.floor(attended / r - held + 1e-9))
  const mustAttend = percent >= required ? 0 : Math.ceil((r * held - attended) / (1 - r) - 1e-9)
  return { percent, canMiss, mustAttend }
}