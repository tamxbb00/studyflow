import type { SortTarget } from '../components/SmartUpload'

/* The folders a file can be sorted into on a semester page: each main subject, plus Question Papers and Lab Records.
   Names must be different from each other (the AI answers with a name), so a repeated title gets its code or number added.
   The AI server accepts names of at most 80 characters. */
export function semesterTargets(
  subjects: { id: string; title: string; code?: string | null }[],
  extra: { id: string; name: string; section: string }[],
): SortTarget[] {
  const out: SortTarget[] = subjects.map((s, i) => {
    const base = s.title.trim().slice(0, 70)
    const dup = subjects.filter((x) => x.title.trim().slice(0, 70) === base).length > 1
    const name = dup ? `${base} (${s.code ?? i + 1})` : base
    return { id: s.id, name, keywords: '' }
  })
  for (const e of extra) out.push({ id: e.id, name: e.name, keywords: '', section: e.section })
  return out
}