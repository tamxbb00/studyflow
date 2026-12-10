import { useEffect, useState } from 'react'

/* The current time, refreshed every `seconds`, so countdowns on the screen stay right. */
export function useNow(seconds = 30): Date {
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), seconds * 1000)
    return () => window.clearInterval(id)
  }, [seconds])
  return now
}