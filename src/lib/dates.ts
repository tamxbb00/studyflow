/* Whole days from today to a date written as YYYY-MM-DD. Negative when it has passed. */
export function daysUntil(date: string, from = new Date()): number | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date)
  if (!m) return null
  const target = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
  const today = Date.UTC(from.getFullYear(), from.getMonth(), from.getDate())
  return Math.round((target - today) / 86400000)
}