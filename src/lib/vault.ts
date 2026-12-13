import { supabase } from './supabase'
import { compressFile } from './compress'

/* The private vault. Files are locked in the browser with a key made from the student's passphrase (PBKDF2 + AES-GCM).
   The passphrase and the key never leave the device, so nobody else can open the files, not even the site owner.
   If the passphrase is forgotten, the files cannot be recovered. */

const ITER = 310_000
const CHECK_TEXT = 'studyflow-vault-ok'
export const VAULT_MAX_BYTES = 10 * 1024 * 1024
export const VAULT_MIN_PASS = 8

export type VaultFile = { id: string; name: string; path: string; size: number; created_at: string }

let key: CryptoKey | null = null // only in memory: closing the tab locks the vault
export const isUnlocked = (): boolean => key !== null
export const lockVault = (): void => {
  key = null
}

const enc = new TextEncoder()
const dec = new TextDecoder()

export function toB64(bytes: Uint8Array): string {
  let s = ''
  for (let i = 0; i < bytes.length; i += 0x8000) s += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(s)
}
export function fromB64(b64: string): Uint8Array<ArrayBuffer> {
  const s = atob(b64)
  const out = new Uint8Array(s.length)
  for (let i = 0; i < s.length; i++) out[i] = s.charCodeAt(i)
  return out
}

async function deriveKey(pass: string, salt: Uint8Array<ArrayBuffer>): Promise<CryptoKey> {
  const base = await crypto.subtle.importKey('raw', enc.encode(pass.normalize('NFKC')), 'PBKDF2', false, ['deriveKey'])
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: ITER, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt'])
}

/* iv (12 bytes) + scrambled bytes */
export async function encryptBytes(k: CryptoKey, data: Uint8Array<ArrayBuffer>): Promise<Uint8Array<ArrayBuffer>> {
  const iv = crypto.getRandomValues(new Uint8Array(12))
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, data))
  const out = new Uint8Array(12 + ct.length)
  out.set(iv, 0)
  out.set(ct, 12)
  return out
}
export async function decryptBytes(k: CryptoKey, blob: Uint8Array<ArrayBuffer>): Promise<Uint8Array<ArrayBuffer>> {
  return new Uint8Array(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: blob.slice(0, 12) }, k, blob.slice(12)))
}

/* Does this student already have a vault? null = could not check. */
export async function vaultState(): Promise<'none' | 'locked' | 'setup' | null> {
  if (!supabase) return null
  const { data, error } = await supabase.from('vault_keys').select('user_id').maybeSingle()
  if (error) return /schema cache|does not exist|Could not find/i.test(error.message) ? 'setup' : null
  return data ? 'locked' : 'none'
}

export async function createVault(pass: string): Promise<string | null> {
  if (!supabase) return 'not signed in'
  if (pass.length < VAULT_MIN_PASS) return 'short'
  const salt = crypto.getRandomValues(new Uint8Array(16))
  const k = await deriveKey(pass, salt)
  const check = await encryptBytes(k, enc.encode(CHECK_TEXT))
  const { error } = await supabase.from('vault_keys').insert({ salt: toB64(salt), check_blob: toB64(check) })
  if (error) return error.message
  key = k
  return null
}

/* 'wrong' when the passphrase does not match. */
export async function unlockVault(pass: string): Promise<string | null> {
  if (!supabase) return 'not signed in'
  const { data, error } = await supabase.from('vault_keys').select('salt,check_blob').maybeSingle()
  if (error || !data) return error?.message ?? 'none'
  const k = await deriveKey(pass, fromB64(data.salt as string))
  try {
    const ok = dec.decode(await decryptBytes(k, fromB64(data.check_blob as string)))
    if (ok !== CHECK_TEXT) return 'wrong'
  } catch {
    return 'wrong'
  }
  key = k
  return null
}

async function nameOf(k: CryptoKey, nameEnc: string): Promise<string> {
  try {
    return dec.decode(await decryptBytes(k, fromB64(nameEnc)))
  } catch {
    return '?'
  }
}

export async function listVault(): Promise<VaultFile[]> {
  if (!supabase || !key) return []
  const { data } = await supabase.from('vault_files').select('id,name_enc,path,size,created_at').order('created_at', { ascending: false })
  const k = key
  return Promise.all(((data ?? []) as { id: string; name_enc: string; path: string; size: number; created_at: string }[]).map(async (r) => ({ id: r.id, name: await nameOf(k, r.name_enc), path: r.path, size: r.size, created_at: r.created_at })))
}

export async function addVaultFile(picked: File): Promise<string | null> {
  if (!supabase || !key) return 'locked'
  const file = (await compressFile(picked)).file // made smaller first, then locked
  if (file.size > VAULT_MAX_BYTES) return 'size'
  const { data: u } = await supabase.auth.getUser()
  const uid = u.user?.id
  if (!uid) return 'not signed in'
  const body = await encryptBytes(key, new Uint8Array(await file.arrayBuffer()))
  const nameEnc = toB64(await encryptBytes(key, enc.encode(file.name.slice(0, 200))))
  const path = `${uid}/${crypto.randomUUID()}.bin`
  const up = await supabase.storage.from('vault').upload(path, new Blob([body], { type: 'application/octet-stream' }), { contentType: 'application/octet-stream', upsert: false })
  if (up.error) return up.error.message
  const ins = await supabase.from('vault_files').insert({ name_enc: nameEnc, path, size: file.size })
  if (ins.error) {
    await supabase.storage.from('vault').remove([path])
    return /vault_full/.test(ins.error.message) ? 'full' : ins.error.message
  }
  return null
}

/* Unlocks one file and saves it to the device. */
export async function openVaultFile(f: VaultFile): Promise<boolean> {
  if (!supabase || !key) return false
  const dl = await supabase.storage.from('vault').download(f.path)
  if (dl.error || !dl.data) return false
  try {
    const plain = await decryptBytes(key, new Uint8Array(await dl.data.arrayBuffer()))
    const url = URL.createObjectURL(new Blob([plain]))
    const a = document.createElement('a')
    a.href = url
    a.download = f.name
    document.body.appendChild(a)
    a.click()
    a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 30_000)
    return true
  } catch {
    return false
  }
}

export async function deleteVaultFile(f: VaultFile): Promise<string | null> {
  if (!supabase) return 'not signed in'
  await supabase.storage.from('vault').remove([f.path])
  const { error } = await supabase.from('vault_files').delete().eq('id', f.id)
  return error ? error.message : null
}

/* Forgot the passphrase: the old files can never be opened again, so this removes them and the vault. */
export async function resetVault(): Promise<string | null> {
  if (!supabase) return 'not signed in'
  const { data } = await supabase.from('vault_files').select('path')
  const paths = ((data ?? []) as { path: string }[]).map((r) => r.path)
  for (let i = 0; i < paths.length; i += 100) await supabase.storage.from('vault').remove(paths.slice(i, i + 100))
  await supabase.from('vault_files').delete().neq('id', '00000000-0000-0000-0000-000000000000')
  const { error } = await supabase.from('vault_keys').delete().neq('user_id', '00000000-0000-0000-0000-000000000000')
  key = null
  return error ? error.message : null
}