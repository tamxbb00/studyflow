import { useCallback, useEffect, useState } from 'react'
import { supabase } from './supabase'
import { track } from './toast'
import { useAuth } from './authContext'

/* scope is '' for My Subjects folders, or e.g. 'anna-r2025:<programme>:<semester>' for a folder added inside a semester. */
export type Folder = { id: string; name: string; keywords: string; created_at: string; scope: string }

/* The student's own subject folders (My Subjects). Private to them through Row Level Security. */
export function useFolders() {
  const { user } = useAuth()
  const [folders, setFolders] = useState<Folder[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [tick, setTick] = useState(0)
  /* false until supabase/010_folder_scope.sql has been run: My Subjects keeps working, semester folders ask for the file. */
  const [scopeReady, setScopeReady] = useState(true)

  useEffect(() => {
    if (!supabase || !user) return
    const client = supabase
    let cancelled = false
    async function load() {
      const withScope = await client.from('folders').select('id,name,keywords,created_at,scope').order('created_at', { ascending: true })
      let rows = withScope.data as unknown as Partial<Folder>[] | null
      let readError = withScope.error
      let ready = true
      if (readError && /scope/i.test(readError.message)) {
        ready = false
        const plain = await client.from('folders').select('id,name,keywords,created_at').order('created_at', { ascending: true })
        rows = plain.data as unknown as Partial<Folder>[] | null
        readError = plain.error
      }
      if (cancelled) return
      if (readError) setError(readError.message)
      else {
        setFolders((rows ?? []).map((f) => ({ scope: '', ...f })) as Folder[])
        setScopeReady(ready)
        setError(null)
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [user, tick])

  const refresh = useCallback(() => setTick((n) => n + 1), [])

  async function create(name: string, keywords: string, scope = ''): Promise<string | null> {
    if (!supabase) return 'Not signed in'
    if (scope && !scopeReady) return 'Run supabase/010_folder_scope.sql in Supabase first (SQL Editor > New query > Run).'
    const { error: e } = await supabase.from('folders').insert({ name: name.trim(), keywords: keywords.trim(), ...(scope ? { scope } : {}) })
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
    scopeReady,
    create: (name: string, keywords: string, scope = '') => track(create(name, keywords, scope), 'folderCreated'),
    setKeywords,
    remove: (id: string) => track(remove(id), 'folderDeleted'),
  }
}