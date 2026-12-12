import { useCallback, useEffect, useState } from 'react'
import { supabase } from './supabase'
import { track } from './toast'
import { useAuth } from './authContext'

export type Folder = { id: string; name: string; keywords: string; created_at: string }

/* The student's own subject folders (My Subjects). Private to them through Row Level Security. */
export function useFolders() {
  const { user } = useAuth()
  const [folders, setFolders] = useState<Folder[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [tick, setTick] = useState(0)

  useEffect(() => {
    if (!supabase || !user) return
    const client = supabase
    let cancelled = false
    async function load() {
      const { data, error: readError } = await client
        .from('folders')
        .select('id,name,keywords,created_at')
        .order('created_at', { ascending: true })
      if (cancelled) return
      if (readError) setError(readError.message)
      else {
        setFolders(data as Folder[])
        setError(null)
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [user, tick])

  const refresh = useCallback(() => setTick((n) => n + 1), [])

  async function create(name: string, keywords: string): Promise<string | null> {
    if (!supabase) return 'Not signed in'
    const { error: e } = await supabase.from('folders').insert({ name: name.trim(), keywords: keywords.trim() })
    if (e) return e.message
    refresh()
    return null
  }

  async function setKeywords(id: string, keywords: string): Promise<string | null> {
    if (!supabase) return 'Not signed in'
    const { error: e } = await supabase.from('folders').update({ keywords }).eq('id', id)
    if (e) return e.message
    refresh()
    return null
  }

  /* Deletes the folder and every file inside it. */
  async function remove(id: string): Promise<string | null> {
    if (!supabase) return 'Not signed in'
    const { data, error: listError } = await supabase.from('notes').select('file_path').eq('section', 'mine').eq('subject', id)
    if (listError) return listError.message
    const paths = (data ?? []).map((r: { file_path: string }) => r.file_path)
    if (paths.length > 0) await supabase.storage.from('notes').remove(paths)
    const { error: n } = await supabase.from('notes').delete().eq('section', 'mine').eq('subject', id)
    if (n) return n.message
    const { error: f } = await supabase.from('folders').delete().eq('id', id)
    if (f) return f.message
    refresh()
    return null
  }

  return {
    folders,
    error,
    create: (name: string, keywords: string) => track(create(name, keywords), 'folderCreated'),
    setKeywords,
    remove: (id: string) => track(remove(id), 'folderDeleted'),
  }
}