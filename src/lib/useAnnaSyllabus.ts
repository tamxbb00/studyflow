import { useEffect, useState } from 'react'
import type { AnnaSyllabus } from '../data/annaSyllabus'

/* The syllabus data is big (about 1 MB), so it is loaded only when a syllabus is shown. */
type Book = Record<string, AnnaSyllabus>
let cache: Book | null = null

export function useAnnaSyllabus(): Book | null {
  const [data, setData] = useState<Book | null>(cache)
  useEffect(() => {
    if (cache) return
    let off = false
    void import('../data/annaSyllabus').then((m) => {
      cache = m.ANNA_SYLLABUS
      if (!off) setData(m.ANNA_SYLLABUS)
    })
    return () => {
      off = true
    }
  }, [])
  return data
}