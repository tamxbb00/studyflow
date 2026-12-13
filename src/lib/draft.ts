import { useEffect, useState } from 'react'

/* Keeps a form on this device while the student types. Nothing is sent to the server. */
export function useDraft<T>(key: string, empty: () => T) {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key)
      return raw ? { ...empty(), ...(JSON.parse(raw) as T) } : empty()
    } catch {
      return empty()
    }
  })
  const [stored, setStored] = useState(true)

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value))
    } catch {
      queueMicrotask(() => setStored(false))
    }
  }, [key, value])

  return [value, setValue, stored] as const
}