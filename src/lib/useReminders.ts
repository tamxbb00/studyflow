import { useEffect, useRef } from 'react'
import { minutesLeft } from './deadline'
import type { Task } from './useTasks'

/* Tasks that are due within 15 minutes. While StudyFlow is open, each one also gets a phone or browser notification
   (when the student allowed notifications). A closed website cannot ring, so the calendar file is the reminder that works when it is closed. */
export function useReminders(tasks: Task[] | null, now: Date): Task[] {
  const sent = useRef(new Set<string>())
  const soon = (tasks ?? []).filter((x) => {
    const left = minutesLeft(x.deadline, now)
    return !x.done && left !== null && left > 0 && left <= 15
  })
  const key = soon.map((x) => x.id).join(',')

  useEffect(() => {
    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return
    for (const x of soon) {
      if (sent.current.has(x.id)) continue
      sent.current.add(x.id)
      const title = `${x.title}`
      const options = { body: `Finish by ${x.deadline}`, icon: '/icon-192.png', tag: x.id }
      void navigator.serviceWorker?.getRegistration().then((reg) => {
        if (reg) void reg.showNotification(title, options)
        else new Notification(title, options)
      })
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key])

  return soon
}