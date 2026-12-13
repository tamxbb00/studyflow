/* Notes the student chose to keep on this device (IndexedDB), so they open without internet.
   They belong to one account: logging out, or another account signing in, removes them. */
import { supabase } from './supabase'

export type OfflineNote = { id: string; name: string; mime: string; size: number; text: string; blob: Blob; savedAt: string }

const DB = 'studyflow-offline'
const STORE = 'notes'
const OWNER = 'studyflow-offline-owner'

const readOwner = (): string | null => {
  try {
    return localStorage.getItem(OWNER)
  } catch {
    return null
  }
}
const writeOwner = (id: string | null) => {
  try {
    if (id) localStorage.setItem(OWNER, id)
    else localStorage.removeItem(OWNER)
  } catch {
    /* ignore */
  }
}

export const hasOffline = (): boolean => readOwner() !== null

function run<T>(mode: IDBTransactionMode, work: (store: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  return new Promise((resolve, reject) => {
    const open = indexedDB.open(DB, 1)
    open.onupgradeneeded = () => open.result.createObjectStore(STORE, { keyPath: 'id' })
    open.onerror = () => reject(open.error)
    open.onsuccess = () => {
      const db = open.result
      const tx = db.transaction(STORE, mode)
      const request = work(tx.objectStore(STORE))
      tx.oncomplete = () => {
        db.close()
        resolve(request.result)
      }
      tx.onabort = tx.onerror = () => {
        db.close()
        reject(tx.error)
      }
    }
  })
}

export async function listOffline(): Promise<OfflineNote[]> {
  try {
    const all = await run<OfflineNote[]>('readonly', (s) => s.getAll() as IDBRequest<OfflineNote[]>)
    return all.sort((a, b) => b.savedAt.localeCompare(a.savedAt))
  } catch {
    return []
  }
}

export async function offlineIds(): Promise<string[]> {
  try {
    return (await run('readonly', (s) => s.getAllKeys())) as string[]
  } catch {
    return []
  }
}

export async function clearOffline(): Promise<void> {
  writeOwner(null)
  try {
    await run('readwrite', (s) => s.clear())
  } catch {
    /* nothing stored */
  }
}

/* Called when someone signs in: notes kept for another account are removed. */
export async function claimOffline(userId: string): Promise<void> {
  const owner = readOwner()
  if (owner && owner !== userId) await clearOffline()
}

export async function removeOffline(id: string): Promise<void> {
  try {
    await run('readwrite', (s) => s.delete(id))
    if ((await offlineIds()).length === 0) writeOwner(null)
  } catch {
    /* nothing stored */
  }
}

export type SaveProblem = 'network' | 'space'

export async function saveOffline(userId: string, note: { id: string; file_name: string; file_path: string; mime_type: string | null; file_size: number }): Promise<SaveProblem | null> {
  if (!supabase) return 'network'
  await claimOffline(userId)
  const [file, row] = await Promise.all([
    supabase.storage.from('notes').download(note.file_path),
    supabase.from('notes').select('content').eq('id', note.id).maybeSingle(),
  ])
  if (file.error || !file.data) return 'network'
  const item: OfflineNote = {
    id: note.id,
    name: note.file_name,
    mime: note.mime_type || file.data.type,
    size: note.file_size,
    text: (row.data as { content?: string | null } | null)?.content ?? '',
    blob: file.data,
    savedAt: new Date().toISOString(),
  }
  try {
    await run('readwrite', (s) => s.put(item))
  } catch {
    return 'space'
  }
  writeOwner(userId)
  void navigator.storage?.persist?.() // asks the browser not to throw the files away when space runs low
  return null
}