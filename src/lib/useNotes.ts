import { useCallback, useEffect, useState } from 'react'
import { supabase } from './supabase'
import { useAuth } from './authContext'

export type Note = {
  id: string
  file_name: string
  file_path: string
  file_size: number
  mime_type: string | null
  created_at: string
}

export const MAX_BYTES = 10 * 1024 * 1024
const ALLOWED = ['pdf', 'png', 'jpg', 'jpeg', 'webp', 'doc', 'docx', 'ppt', 'pptx', 'txt']

export type UploadProblem = 'type' | 'size' | string

/* The notes in one subject folder: list, upload, open and delete.
   Files go to the private "notes" bucket under <user id>/..., the list lives in the notes table. */
export function useNotes(section: string, subject: string) {
  const { user } = useAuth()
  const [notes, setNotes] = useState<Note[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [tick, setTick] = useState(0)

  useEffect(() => {
    if (!supabase || !user) return
    const client = supabase
    let cancelled = false

    async function load() {
      const { data, error: readError } = await client
        .from('notes')
        .select('id,file_name,file_path,file_size,mime_type,created_at')
        .eq('section', section)
        .eq('subject', subject)
        .order('created_at', { ascending: false })
      if (cancelled) return
      if (readError) setError(readError.message)
      else {
        setNotes(data as Note[])
        setError(null)
      }
      setLoading(false)
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [user, section, subject, tick])

  const refresh = useCallback(() => setTick((n) => n + 1), [])

  /* Returns null when it worked, or 'type' / 'size' / an error message. */
  async function upload(file: File): Promise<UploadProblem | null> {
    if (!supabase || !user) return 'Not signed in'
    const ext = file.name.split('.').pop()?.toLowerCase() ?? ''
    if (!ALLOWED.includes(ext)) return 'type'
    if (file.size > MAX_BYTES) return 'size'

    const safe = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
    const path = `${user.id}/${section}/${subject}/${Date.now()}-${safe}`

    const { error: upError } = await supabase.storage
      .from('notes')
      .upload(path, file, { contentType: file.type || undefined, upsert: false })
    if (upError) return upError.message

    const { error: rowError } = await supabase.from('notes').insert({
      section,
      subject,
      file_name: file.name,
      file_path: path,
      file_size: file.size,
      mime_type: file.type || null,
    })
    if (rowError) {
      await supabase.storage.from('notes').remove([path]) // do not leave an orphan file behind
      return rowError.message
    }
    refresh()
    return null
  }

  async function remove(note: Note): Promise<string | null> {
    if (!supabase) return 'Not signed in'
    const { error: delRow } = await supabase.from('notes').delete().eq('id', note.id)
    if (delRow) return delRow.message
    await supabase.storage.from('notes').remove([note.file_path])
    refresh()
    return null
  }

  /* Opens the file in a new tab using a link that works for 2 minutes. */
  async function open(note: Note): Promise<string | null> {
    if (!supabase) return 'Not signed in'
    const tab = window.open('about:blank', '_blank') // opened first so the browser does not block it
    const { data, error: urlError } = await supabase.storage.from('notes').createSignedUrl(note.file_path, 120)
    if (urlError || !data) {
      tab?.close()
      return urlError?.message ?? 'Could not open the file'
    }
    if (tab) tab.location.href = data.signedUrl
    else window.location.href = data.signedUrl
    return null
  }

  return { notes, loading, error, upload, remove, open }
}