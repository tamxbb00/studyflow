import { useEffect, useState } from 'react'

export type Syl = { t?: string; l?: number[]; o?: string[]; b?: string[]; a?: string; r?: string[]; e?: string[] }

/* The syllabus text is split into small files by course-code prefix (MA25, CS25, ...) and loaded only when needed. */
const shards = import.meta.glob('../data/annaSyl/*.json', { import: 'default' }) as Record<string, () => Promise<Record<string, Syl>>>
const loaded = new Map<string, Record<string, Syl>>()

export function useSyllabus(code: string | null): { loading: boolean; rec: Syl | null } {
  const clean = code ? code.replace(/\.$/, '') : null
  const [res, setRes] = useState<{ code: string; rec: Syl | null } | null>(null)

  useEffect(() => {
    if (!clean) return
    let off = false
    const key = `../data/annaSyl/${clean.slice(0, 4)}.json`
    const load = shards[key]
    if (!load) {
      void Promise.resolve().then(() => {
        if (!off) setRes({ code: clean, rec: null })
      })
      return () => {
        off = true
      }
    }
    const have = loaded.get(key)
    const pending = have
      ? Promise.resolve(have)
      : load().then((m) => {
          loaded.set(key, m)
          return m
        })
    void pending.then((m) => {
      if (!off) setRes({ code: clean, rec: m[clean] ?? null })
    })
    return () => {
      off = true
    }
  }, [clean])

  const ready = res !== null && res.code === clean
  return { loading: clean !== null && !ready, rec: ready ? res.rec : null }
}