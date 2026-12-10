/* A calendar file (.ics) so deadlines ring on the phone even when StudyFlow is closed. */
export type IcsEvent = { title: string; start: Date; end: Date; description?: string }

const p2 = (n: number) => String(n).padStart(2, '0')
const local = (d: Date) => `${d.getFullYear()}${p2(d.getMonth() + 1)}${p2(d.getDate())}T${p2(d.getHours())}${p2(d.getMinutes())}00`
const utc = (d: Date) => `${d.getUTCFullYear()}${p2(d.getUTCMonth() + 1)}${p2(d.getUTCDate())}T${p2(d.getUTCHours())}${p2(d.getUTCMinutes())}${p2(d.getUTCSeconds())}Z`
const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n')

/* Lines longer than 75 bytes are folded, as the format requires. */
function fold(line: string): string[] {
  const out: string[] = []
  let rest = line
  while (new TextEncoder().encode(rest).length > 74) {
    let cut = Math.min(rest.length, 60)
    while (cut > 1 && new TextEncoder().encode(rest.slice(0, cut)).length > 72) cut--
    out.push(rest.slice(0, cut))
    rest = ` ${rest.slice(cut)}`
  }
  out.push(rest)
  return out
}

export function buildIcs(events: IcsEvent[], now = new Date()): string {
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//StudyFlow//Tasks//EN', 'CALSCALE:GREGORIAN']
  events.forEach((e, i) => {
    lines.push(
      'BEGIN:VEVENT',
      `UID:${now.getTime()}-${i}@studyflow`,
      `DTSTAMP:${utc(now)}`,
      `DTSTART:${local(e.start)}`,
      `DTEND:${local(e.end)}`,
      `SUMMARY:${esc(e.title)}`,
      ...(e.description ? [`DESCRIPTION:${esc(e.description)}`] : []),
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(e.title)}`, 'TRIGGER:PT0M', 'END:VALARM',
      'BEGIN:VALARM', 'ACTION:DISPLAY', `DESCRIPTION:${esc(`5 minutes left: ${e.title}`)}`, 'TRIGGER;RELATED=END:-PT5M', 'END:VALARM',
      'END:VEVENT',
    )
  })
  lines.push('END:VCALENDAR')
  return `${lines.flatMap(fold).join('\r\n')}\r\n`
}