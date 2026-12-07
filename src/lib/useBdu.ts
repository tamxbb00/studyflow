import { useEffect, useState } from 'react'
import type { BduProgramme } from '../data/bdu'
import type { BduAllied } from '../data/bduCommon'

export type BduData = { programmes: BduProgramme[]; common: BduProgramme[]; allied: BduAllied[] }

/* The Bharathidasan data is big (about 400 KB), so it is loaded only when a Bharathidasan page opens. */
let cache: BduData | null = null

export function useBdu(): BduData | null {
  const [data, setData] = useState<BduData | null>(cache)
  useEffect(() => {
    if (cache) return
    let off = false
    void Promise.all([import('../data/bdu'), import('../data/bduCommon')]).then(([a, b]) => {
      cache = { programmes: a.BDU_PROGRAMMES, common: b.BDU_COMMON, allied: b.BDU_ALLIED }
      if (!off) setData(cache)
    })
    return () => {
      off = true
    }
  }, [])
  return data
}

/* A short, URL-safe id for a course: its semester and its place in that semester's list. */
export function bduKey(sem: number, index: number): string {
  return `s${sem}-${index + 1}`
}