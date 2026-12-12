import { useCallback, useEffect, useState } from 'react'

/* A countdown for "Resend code": start(60) begins it, seconds counts down to 0. */
export function useCooldown(): { seconds: number; start: (from: number) => void } {
  const [seconds, setSeconds] = useState(0)
  useEffect(() => {
    if (seconds <= 0) return
    const id = window.setTimeout(() => setSeconds((s) => s - 1), 1000)
    return () => window.clearTimeout(id)
  }, [seconds])
  const start = useCallback((from: number) => setSeconds(from), [])
  return { seconds, start }
}