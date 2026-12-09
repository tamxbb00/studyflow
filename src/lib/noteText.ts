import { extractText } from './extractText'
import { supabase } from './supabase'

const cache = new Map<string, string>()

/* Downloads a note and reads its text. Returns an empty string when the file has no readable text. */
export async function loadNoteText(note: { file_path: string; file_name: string }): Promise<string> {
  const hit = cache.get(note.file_path)
  if (hit !== undefined) return hit
  if (!supabase) return ''
  const { data, error } = await supabase.storage.from('notes').download(note.file_path)
  if (error || !data) return ''
  const text = await extractText(new File([data], note.file_name, { type: data.type }))
  cache.set(note.file_path, text)
  return text
}