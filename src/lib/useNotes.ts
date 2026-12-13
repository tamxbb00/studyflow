import { useCallback, useEffect, useState } from 'react'
import { supabase } from './supabase'
import { useAuth } from './authContext'
import { extractText } from './extractText'
import { report, track, notify } from './toast'
import { compressFile, sizeText } from './compress'

export type Note = {
  id: string
  file_name: string
  file_path: string
  file_size: number
  mime_type: string | null
  created_at: string
}

export const MAX_BYTES = 10 * 1024 * 1024
/* Each student's soft share of the free storage. The whole free plan is about 1 GB for everyone together. */
export const STUDENT_QUOTA = 100 * 1024 * 1024
export const ALLOWED = ['pdf', 'png', 'jpg', 'jpeg', 'webp', 'doc', 'docx', 'ppt', 'pptx', 'txt']

export type UploadProblem = 'type' | 'size' | 'quota' | string

/* How many bytes this student has stored in total. */
export async function usedBytes(): Promise<number> {
  if (!supabase) return 0
  const { data } = await supabase.from('notes').select('file_size')
  return (data ?? []).reduce((sum: number, r: { file_size: number }) => sum + (r.file_size ?? 0), 0)
}

/* Saves one file into a subject folder: the file goes to the private bucket, a row goes in the notes table.
   `content` is the readable text of the file, saved so search can find it.
   Photos, scanned PDFs and Word/PowerPoint pictures are made smaller first (pass { compress: false } for a file the app just built itself).
   Returns null when it worked, or 'type' / 'size' / 'quota' / an error message. */
export async function uploadNote(userId: string, section: string, subject: string, file: File, content?: string, opts?: { compress?: boolean }): Promise<UploadProblem | null> {
  const info = { from: file.size, to: file.size }
  const problem = await uploadNoteCore(userId, section, subject, file, content, opts?.compress !== false, info)
  if (problem === null && info.to < info.from) {
    notify('ok', 'uploadedSmaller', { from: sizeText(info.from), to: sizeText(info.to) })
    return null
  }
  return report(problem, 'uploaded')
}

async function uploadNoteCore(userId: string, section: string, subject: string, original: File, content: string | undefined, compress: boolean, info: { from: number; to: number }): Promise<UploadProblem | null> {
  if (!supabase) return 'Not signed in'
  const ext = original.name.split('.').pop()?.toLowerCase() ?? ''
  if (!ALLOWED.includes(ext)) return 'type'
  if (original.size > MAX_BYTES * 6) return 'size' // far too big to even try making smaller

  const text = content ?? (await extractText(original)) // read the words from the original, before it is made smaller
  const file = compress ? (await compressFile(original)).file : original
  info.to = file.size
  if (file.size > MAX_BYTES) return 'size'
  if ((await usedBytes()) + file.size > STUDENT_QUOTA) return 'quota'

  const safe = file.name.replace(/[^a-zA-Z0-9._-]/g, '_')
  const part = (x: string) => x.replace(/[^a-zA-Z0-9._-]/g, '_') // storage keys reject characters such as ~
  const path = `${userId}/${part(section)}/${part(subject)}/${Date.now()}-${safe}`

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
    content: text,
  })
  if (rowError) {
    await supabase.storage.from('notes').remove([path]) // do not leave an orphan file behind
    return rowError.message
  }
  return null
}

/* The notes in one subject folder: list, upload, rename, move, open and delete. */
export function useNotes(section: string, subject: string) {
  const { user } = useAuth()
  const [notes, setNotes] = useState<Note[]>([])
  const [used, setUsed] = useState(0)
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
      const total = await usedBytes()
      if (cancelled) return
      if (readError) setError(readError.message)
      else {
        setNotes(data as Note[])
        setUsed(total)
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

  /* Returns null when it worked, or 'type' / 'size' / 'quota' / an error message. */
  async function upload(file: File): Promise<UploadProblem | null> {
    if (!user) return 'Not signed in'
    const problem = await uploadNote(user.id, section, subject, file)
    if (!problem) refresh()
    return problem
  }

  async function rename(note: Note, name: string): Promise<string | null> {
    if (!supabase) return 'Not signed in'
    const clean = name.trim().slice(0, 150)
    if (!clean) return null
    const { error: e } = await supabase.from('notes').update({ file_name: clean }).eq('id', note.id)
    if (e) return e.message
    refresh()
    return null
  }

  /* Moves a note to another folder in the same section. The file itself stays where it is. */
  async function move(note: Note, toSubject: string): Promise<string | null> {
    if (!supabase) return 'Not signed in'
    const { error: e } = await supabase.from('notes').update({ subject: toSubject }).eq('id', note.id)
    if (e) return e.message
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

  return {
    notes,
    used,
    loading,
    error,
    upload,
    rename: (note: Note, name: string) => track(rename(note, name), 'renamed'),
    move: (note: Note, toSubject: string) => track(move(note, toSubject), 'moved'),
    remove: (note: Note) => track(remove(note), 'deleted'),
    open: (note: Note) => track(open(note), null),
  }
}