import { useEffect, useState } from 'react'
import type { AnnaCourse, AnnaProgramme } from '../data/anna2025'

/* The Anna University data is big (about 370 KB), so it is loaded only when an Anna page opens. */
let cache: AnnaProgramme[] | null = null

export function useAnna(): AnnaProgramme[] | null {
  const [data, setData] = useState<AnnaProgramme[] | null>(cache)
  useEffect(() => {
    if (cache) return
    let off = false
    void import('../data/anna2025').then((m) => {
      cache = m.ANNA_2025
      if (!off) setData(m.ANNA_2025)
    })
    return () => {
      off = true
    }
  }, [])
  return data
}

/* A short, URL-safe id for a course: its code, or a slug of its title (elective rows have no code). */
export function courseKey(sem: number, c: AnnaCourse): string {
  if (c.code) return c.code
  const slug = c.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  return `s${sem}-${slug}`
}