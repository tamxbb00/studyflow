import { useCallback, useEffect, useState } from 'react'
import { supabase } from './supabase'
import { useAuth } from './authContext'
import { ALLOWED, MAX_BYTES } from './useNotes'
import { compressFile } from './compress'

export type Group = { id: string; name: string; code: string; owner_id: string; created_at: string }
export type Member = { user_id: string; role: 'owner' | 'member'; member_name: string }
export type GroupFile = { id: string; folder: string; file_name: string; file_path: string; file_size: number; uploader_name: string; uploaded_by: string | null; created_at: string }

/* Turns a database error into a short code the pages can show in the right language. */
export type GroupProblem = 'not_found' | 'full' | 'too_many' | 'group_full' | 'type' | 'size' | 'setup' | string

function problemOf(message: string): GroupProblem {
  if (/not_found/.test(message)) return 'not_found'
  if (/too_many_groups/.test(message)) return 'too_many'
  if (/group_full/.test(message)) return 'group_full'
  if (/\bfull\b/.test(message)) return 'full'
  if (/schema cache|does not exist|Could not find/i.test(message)) return 'setup'
  return message
}

/* Only the first name is shown to classmates. */
export const firstName = (full: string | null | undefined): string => (full ?? '').trim().split(/\s+/)[0]?.slice(0, 40) ?? ''

export const prettyCode = (c: string): string => (c.length === 10 ? `${c.slice(0, 5)}-${c.slice(5)}` : c)

/* The groups this student belongs to, with how many members each has. */
export function useGroups() {
  const { user } = useAuth()
  const [groups, setGroups] = useState<(Group & { members: number })[] | null>(null)
  const [error, setError] = useState<GroupProblem | null>(null)
  const [tick, setTick] = useState(0)
  const reload = useCallback(() => setTick((n) => n + 1), [])

  useEffect(() => {
    if (!supabase || !user) return
    const client = supabase
    let off = false
    void (async () => {
      const g = await client.from('groups').select('id,name,code,owner_id,created_at').order('created_at', { ascending: false })
      if (off) return
      if (g.error) {
        setError(problemOf(g.error.message))
        setGroups([])
        return
      }
      const m = await client.from('group_members').select('group_id')
      if (off) return
      const counts = new Map<string, number>()
      for (const r of (m.data ?? []) as { group_id: string }[]) counts.set(r.group_id, (counts.get(r.group_id) ?? 0) + 1)
      setError(null)
      setGroups(((g.data ?? []) as Group[]).map((x) => ({ ...x, members: counts.get(x.id) ?? 1 })))
    })()
    return () => {
      off = true
    }
  }, [user, tick])

  return { groups, error, reload }
}

export async function createGroup(name: string, displayName: string): Promise<{ id?: string; problem?: GroupProblem }> {
  if (!supabase) return { problem: 'not signed in' }
  const { data, error } = await supabase.rpc('create_group', { group_name: name.trim(), display_name: displayName })
  return error ? { problem: problemOf(error.message) } : { id: data as string }
}

export async function joinGroup(code: string, displayName: string): Promise<{ id?: string; problem?: GroupProblem }> {
  if (!supabase) return { problem: 'not signed in' }
  const { data, error } = await supabase.rpc('join_group', { group_code: code, display_name: displayName })
  return error ? { problem: problemOf(error.message) } : { id: data as string }
}

/* One group: its details, members and files. */
export function useGroup(id: string) {
  const { user } = useAuth()
  const [group, setGroup] = useState<Group | null | undefined>(undefined)
  const [members, setMembers] = useState<Member[]>([])
  const [files, setFiles] = useState<GroupFile[]>([])
  const [tick, setTick] = useState(0)
  const reload = useCallback(() => setTick((n) => n + 1), [])

  useEffect(() => {
    if (!supabase || !user) return
    const client = supabase
    let off = false
    void (async () => {
      const [g, m, f] = await Promise.all([
        client.from('groups').select('id,name,code,owner_id,created_at').eq('id', id).maybeSingle(),
        client.from('group_members').select('user_id,role,member_name').eq('group_id', id).order('joined_at', { ascending: true }),
        client.from('group_files').select('id,folder,file_name,file_path,file_size,uploader_name,uploaded_by,created_at').eq('group_id', id).order('created_at', { ascending: false }),
      ])
      if (off) return
      setGroup((g.data as Group | null) ?? null)
      setMembers((m.data ?? []) as Member[])
      setFiles((f.data ?? []) as GroupFile[])
    })()
    return () => {
      off = true
    }
  }, [id, user, tick])

  return { group, members, files, reload }
}

const safeName = (s: string): string => s.replace(/[^a-zA-Z0-9._-]/g, '_')

/* Uploads one file into a group folder. Returns null when it worked, or a GroupProblem. */
export async function addGroupFile(groupId: string, folder: string, picked: File | Blob, pickedName: string): Promise<GroupProblem | null> {
  if (!supabase) return 'not signed in'
  const ext = pickedName.split('.').pop()?.toLowerCase() ?? ''
  if (!ALLOWED.includes(ext)) return 'type'
  const small = (await compressFile(new File([picked], pickedName, { type: picked.type }))).file // lighter photos and scans save group space too
  const file: File | Blob = small
  const fileName = small.name
  if (file.size > MAX_BYTES) return 'size'
  const path = `${groupId}/${Date.now()}-${Math.random().toString(36).slice(2, 7)}-${safeName(fileName)}`
  const up = await supabase.storage.from('group-files').upload(path, file, { contentType: file.type || undefined, upsert: false })
  if (up.error) return problemOf(up.error.message)
  const ins = await supabase.from('group_files').insert({
    group_id: groupId,
    folder: folder.trim().slice(0, 60) || 'General',
    file_name: fileName.slice(0, 200),
    file_path: path,
    file_size: file.size,
    mime_type: file.type || null,
  })
  if (ins.error) {
    await supabase.storage.from('group-files').remove([path]) // no orphan file left behind
    return problemOf(ins.error.message)
  }
  return null
}

/* Copies the files of one of the student's own folders into a group folder. Returns how many were copied, and the first problem if any. */
export async function shareFolder(groupId: string, folderName: string, folderId: string): Promise<{ copied: number; problem?: GroupProblem }> {
  if (!supabase) return { copied: 0, problem: 'not signed in' }
  const { data } = await supabase.from('notes').select('file_name,file_path').eq('subject', folderId).order('created_at', { ascending: true }).limit(40)
  let copied = 0
  for (const n of (data ?? []) as { file_name: string; file_path: string }[]) {
    const blob = await supabase.storage.from('notes').download(n.file_path)
    if (blob.error || !blob.data) continue
    const problem = await addGroupFile(groupId, folderName, blob.data, n.file_name)
    if (problem) return { copied, problem }
    copied++
  }
  return { copied }
}

export async function openGroupFile(path: string): Promise<boolean> {
  if (!supabase) return false
  const { data, error } = await supabase.storage.from('group-files').createSignedUrl(path, 300)
  if (error || !data) return false
  window.open(data.signedUrl, '_blank', 'noopener,noreferrer')
  return true
}

export async function deleteGroupFile(f: { id: string; file_path: string }): Promise<string | null> {
  if (!supabase) return 'not signed in'
  await supabase.storage.from('group-files').remove([f.file_path])
  const { error } = await supabase.from('group_files').delete().eq('id', f.id)
  return error ? error.message : null
}

export async function removeMember(groupId: string, userId: string): Promise<string | null> {
  if (!supabase) return 'not signed in'
  const { error } = await supabase.from('group_members').delete().eq('group_id', groupId).eq('user_id', userId)
  return error ? error.message : null
}

/* The owner deletes the whole group: its stored files go first, then the group (the rows follow automatically). */
export async function deleteGroup(groupId: string): Promise<string | null> {
  if (!supabase) return 'not signed in'
  const { data } = await supabase.from('group_files').select('file_path').eq('group_id', groupId)
  const paths = ((data ?? []) as { file_path: string }[]).map((r) => r.file_path)
  for (let i = 0; i < paths.length; i += 100) await supabase.storage.from('group-files').remove(paths.slice(i, i + 100))
  const { error } = await supabase.from('groups').delete().eq('id', groupId)
  return error ? error.message : null
}
/* ---- Reports and "new in my groups" ---- */
export type ReportReason = 'wrong' | 'copyright' | 'abuse' | 'other'

/* Reports a file (fileId) or a whole group (fileId null) to the site owner. Returns null when it worked, or a problem. */
export async function reportItem(groupId: string, fileId: string | null, reason: ReportReason, note: string): Promise<GroupProblem | null> {
  if (!supabase) return 'not signed in'
  const { error } = await supabase.rpc('report_item', { gid: groupId, fid: fileId, why: reason, details: note.trim().slice(0, 300) })
  if (!error) return null
  if (/too_many_reports/.test(error.message)) return 'too_many_reports'
  return problemOf(error.message)
}

/* How many files others added to each of my groups since I last opened it. */
export function useNewCounts(): { counts: Map<string, number>; total: number } {
  const { user } = useAuth()
  const [counts, setCounts] = useState<Map<string, number>>(new Map())
  useEffect(() => {
    if (!supabase || !user) return
    let off = false
    void supabase.rpc('group_new_counts').then(({ data, error }) => {
      if (off || error) return
      setCounts(new Map(((data ?? []) as { group_id: string; n: number }[]).map((r) => [r.group_id, r.n])))
    })
    return () => {
      off = true
    }
  }, [user])
  let total = 0
  for (const n of counts.values()) total += n
  return { counts, total }
}

export async function markGroupSeen(groupId: string): Promise<void> {
  if (!supabase) return
  await supabase.rpc('mark_group_seen', { gid: groupId })
}