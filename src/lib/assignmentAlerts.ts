import { useEffect, useRef } from 'react'
import { buildIcs } from './ics'
import { daysLeft, today, type Assignment } from './useAssignments'

/* How a due date reads: late, today, tomorrow, or in N days. */
export function dueText(due: string, now: Date, ta: boolean): { text: string; tone: string } {
  const d = daysLeft(due, now)
  if (d < 0) return { text: ta ? `${-d} நாள் தாமதம்` : `${-d} day${d === -1 ? '' : 's'} late`, tone: 'text-red-400' }
  if (d === 0) return { text: ta ? 'இன்றே கடைசி நாள்' : 'Due today', tone: 'font-semibold' }
  if (d === 1) return { text: ta ? 'நாளை கடைசி நாள்' : 'Due tomorrow', tone: 'font-semibold' }
  return { text: ta ? `${d} நாட்கள் உள்ளன` : `${d} days left`, tone: 'text-mute' }
}

/* Sends a phone or browser notification for assignments due today, tomorrow or late. Used while StudyFlow is open. */
export function useAssignmentAlerts(open: Assignment[]): void {
  const sent = useRef(new Set<string>())
  const key = open.map((x) => x.id).join(',')
  useEffect(() => {
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return
    const stamp = today()
    for (const x of open) {
      const id = `${x.id}@${stamp}`
      if (sent.current.has(id)) continue
      try {
        if (localStorage.getItem(`asg-alert:${id}`)) continue
        localStorage.setItem(`asg-alert:${id}`, '1')
      } catch {
        /* storage blocked: the in-memory set still stops repeats */
      }
      sent.current.add(id)
      const title = `${x.subject_title || x.subject_key}: Assignment ${x.n}`
      const options = { body: `Due ${x.due}`, icon: '/icon-192.png', tag: id }
      void navigator.serviceWorker?.getRegistration().then((reg) => {
        if (reg) void reg.showNotification(title, options)
        else new Notification(title, options)
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])
}

/* Downloads a calendar file: each assignment with a date becomes an event that rings on the due day (and the evening before). */
export function downloadAssignmentCalendar(list: Assignment[]): void {
  const events = list
    .filter((x) => !x.done && x.due)
    .map((x) => {
      const [y, m, d] = (x.due as string).split('-').map(Number)
      const end = new Date(y, m - 1, d, 18, 0)
      return { title: `Assignment ${x.n} due: ${x.subject_title || x.subject_key}`, start: new Date(y, m - 1, d, 9, 0), end }
    })
    .filter((e) => e.end.getTime() > Date.now())
  if (events.length === 0) return
  const url = URL.createObjectURL(new Blob([buildIcs(events)], { type: 'text/calendar' }))
  const a = document.createElement('a')
  a.href = url
  a.download = 'studyflow-assignments.ics'
  a.click()
  URL.revokeObjectURL(url)
}