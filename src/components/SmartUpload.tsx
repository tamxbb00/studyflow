import { useRef, useState } from 'react'
import { useLang } from '../i18n/langContext'
import { useAuth } from '../lib/authContext'
import { addKeywords, isSure, learnWords, rankFolders } from '../lib/autosort'
import { extractText } from '../lib/extractText'
import { sortWithAi } from '../lib/sortAi'
import { uploadNote } from '../lib/useNotes'
import PasteButton from './PasteButton'

type Item = {
  key: string
  file: File
  text: string
  by: 'ai' | 'keywords'
  confidence: number
  sure: boolean
  choice: string
  note: string | null
  state: 'ask' | 'saving' | 'done'
  message: string | null
}

/* Anything a file can be sorted into: one of the student's own folders, or a subject folder of a university semester.
   `section` is set when the target stores its notes under a different section than the rest. */
export type SortTarget = { id: string; name: string; keywords: string; section?: string }

const smallButton = 'btn rounded-xl border border-line bg-glass2 px-3 py-1.5 text-sm font-semibold text-ink'

/* Upload a file and AI suggests the folder (through the server function /api/sort).
   A folder is chosen for the student only when the AI is at least 50% sure. Otherwise the file stays "Unsorted" until the student picks.
   If the AI cannot be reached, the on-device keyword match is used, and it also chooses only when it is clearly sure. */
export default function SmartUpload({
  folders,
  onLearn,
  section = 'mine',
  onSaved,
  hint,
  title,
}: {
  folders: SortTarget[]
  onLearn?: (id: string, keywords: string) => Promise<string | null>
  section?: string
  onSaved?: () => void
  hint?: string
  title?: string
}) {
  const { t, lang } = useLang()
  const { user } = useAuth()
  const input = useRef<HTMLInputElement>(null)
  const [items, setItems] = useState<Item[]>([])
  const [reading, setReading] = useState(false)
  const tx = (en: string, ta: string) => (lang === 'ta' ? ta : en)

  async function decide(file: File, text: string): Promise<Omit<Item, 'key' | 'file' | 'text' | 'state' | 'message'>> {
    const ai = await sortWithAi({ name: file.name, text }, folders.map((f) => f.name))
    if (ai.ok) {
      const hit = ai.sorted ? folders.find((f) => f.name === ai.folder) : undefined
      return { by: 'ai', confidence: ai.confidence, sure: !!hit, choice: hit ? hit.id : '', note: null }
    }
    // The AI could not answer: fall back to the keyword match on this device. Choose a folder only when it is clearly the winner.
    const ranked = rankFolders({ name: file.name, text }, folders)
    const sure = isSure(ranked)
    const note =
      ai.reason === 'limit'
        ? tx('Daily sort limit reached, so the keyword match was used.', 'இன்றைய வகைப்படுத்தும் வரம்பு முடிந்தது, எனவே சொல் பொருத்தம் பயன்படுத்தப்பட்டது.')
        : tx('AI could not be reached, so the keyword match was used.', 'AI-ஐத் தொடர்பு கொள்ள முடியவில்லை, எனவே சொல் பொருத்தம் பயன்படுத்தப்பட்டது.')
    return { by: 'keywords', confidence: 0, sure, choice: sure ? ranked[0].id : '', note }
  }

  async function pick(files: FileList | null) {
    if (!files || files.length === 0 || folders.length === 0) return
    setReading(true)
    const added: Item[] = []
    for (const file of Array.from(files)) {
      const text = await extractText(file)
      const verdict = await decide(file, text)
      added.push({ key: `${file.name}-${file.size}-${Date.now()}-${added.length}`, file, text, ...verdict, state: 'ask', message: null })
    }
    setItems((old) => [...added, ...old])
    setReading(false)
    if (input.current) input.current.value = ''
  }

  const patch = (key: string, change: Partial<Item>) =>
    setItems((old) => old.map((i) => (i.key === key ? { ...i, ...change } : i)))

  async function save(item: Item) {
    const folder = folders.find((f) => f.id === item.choice)
    if (!folder || !user) return
    patch(item.key, { state: 'saving', message: null })
    const problem = await uploadNote(user.id, folder.section ?? section, folder.id, item.file, item.text)
    if (problem) {
      const text = problem === 'type' ? t('fileType') : problem === 'size' ? t('fileTooBig') : problem === 'quota' ? t('quotaFull') : t('uploadFailed', { message: problem })
      patch(item.key, { state: 'ask', message: text })
      return
    }
    if (onLearn) {
      const learned = learnWords({ name: item.file.name, text: item.text }, folder)
      if (learned) await onLearn(folder.id, addKeywords(folder.keywords, learned))
    }
    patch(item.key, { state: 'done', message: t('savedTo', { name: folder.name }) })
    onSaved?.()
  }

  const name = (id: string) => folders.find((f) => f.id === id)?.name ?? ''

  function verdictText(i: Item): string {
    if (i.sure) {
      const base = t('looksLike', { name: name(i.choice) })
      return i.by === 'ai' ? `${base} (${Math.round(i.confidence * 100)}%)` : base
    }
    return i.by === 'ai'
      ? tx('Unsorted. AI is not sure, so please pick a folder.', 'வகைப்படுத்தப்படவில்லை. AI-க்கு உறுதியாகத் தெரியவில்லை, எனவே கோப்புறையைத் தேர்ந்தெடுங்கள்.')
      : t('noMatch')
  }

  return (
    <section className="space-y-3 rounded-2xl border border-line bg-glass p-5 backdrop-blur-md">
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <h2 className="text-lg font-bold">{title ?? t('smartUploadTitle')}</h2>
        <div className="flex flex-wrap justify-end gap-2">
          <button
            type="button"
            disabled={reading || folders.length === 0}
            onClick={() => input.current?.click()}
            className={`${smallButton} disabled:opacity-50`}
          >
            {reading ? t('analysing') : t('chooseFiles')}
          </button>
          <PasteButton accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx,.ppt,.pptx,.txt" disabled={reading || folders.length === 0} className={`${smallButton} disabled:opacity-50`} onFiles={(f) => void pick(f)} />
        </div>
        <input
          ref={input}
          type="file"
          multiple
          accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx,.ppt,.pptx,.txt"
          className="hidden"
          onChange={(e) => void pick(e.target.files)}
        />
      </div>
      <p className="text-xs text-mute">{folders.length === 0 ? t('smartNeedFolder') : (hint ?? t('smartUploadHint'))}</p>

      <ul className="space-y-2">
        {items.map((i) => (
          <li key={i.key} className="space-y-2 rounded-xl border border-line bg-glass2 px-3 py-3">
            <p className="truncate text-sm font-semibold">{i.file.name}</p>
            {i.state === 'done' ? (
              <p className="text-sm text-mute">{i.message}</p>
            ) : (
              <>
                <p className="text-sm text-mute">{verdictText(i)}</p>
                {i.note && <p className="text-xs text-mute">{i.note}</p>}
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={i.choice}
                    onChange={(e) => patch(i.key, { choice: e.target.value })}
                    aria-label={t('whichFolder')}
                    className="min-w-0 flex-1 rounded-xl border border-line bg-glass px-3 py-2 text-sm text-ink"
                  >
                    <option value="">{i.sure ? t('whichFolder') : tx('Unsorted: pick a folder', 'வகைப்படுத்தப்படாதது: கோப்புறையைத் தேர்ந்தெடுங்கள்')}</option>
                    {folders.map((f) => (
                      <option key={f.id} value={f.id}>
                        {f.name}
                      </option>
                    ))}
                  </select>
                  <button
                    type="button"
                    disabled={!i.choice || i.state === 'saving'}
                    onClick={() => void save(i)}
                    className={`${smallButton} disabled:opacity-50`}
                  >
                    {i.state === 'saving' ? t('uploading') : i.sure ? t('yesMove') : t('saveHere')}
                  </button>
                </div>
                {i.message && <p className="text-sm text-red-400">{i.message}</p>}
              </>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}