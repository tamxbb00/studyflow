import { useRef, useState } from 'react'
import { useLang } from '../i18n/langContext'
import { useAuth } from '../lib/authContext'
import { addKeywords, isSure, learnWords, rankFolders, type Ranked } from '../lib/autosort'
import { extractText } from '../lib/extractText'
import { uploadNote } from '../lib/useNotes'
import type { Folder } from '../lib/useFolders'

type Item = {
  key: string
  file: File
  text: string
  ranked: Ranked[]
  sure: boolean
  choice: string
  state: 'ask' | 'saving' | 'done'
  message: string | null
}

const smallButton = 'btn rounded-xl border border-line bg-glass2 px-3 py-1.5 text-sm font-semibold text-ink'

/* Upload a file and the site suggests the folder. The student confirms, and the folder learns from the answer. */
export default function SmartUpload({
  folders,
  onLearn,
}: {
  folders: Folder[]
  onLearn: (id: string, keywords: string) => Promise<string | null>
}) {
  const { t } = useLang()
  const { user } = useAuth()
  const input = useRef<HTMLInputElement>(null)
  const [items, setItems] = useState<Item[]>([])
  const [reading, setReading] = useState(false)

  async function pick(files: FileList | null) {
    if (!files || files.length === 0 || folders.length === 0) return
    setReading(true)
    const added: Item[] = []
    for (const file of Array.from(files)) {
      const text = await extractText(file)
      const ranked = rankFolders({ name: file.name, text }, folders)
      const sure = isSure(ranked)
      added.push({
        key: `${file.name}-${file.size}-${Date.now()}-${added.length}`,
        file,
        text,
        ranked,
        sure,
        choice: ranked[0] && ranked[0].score > 0 ? ranked[0].id : '',
        state: 'ask',
        message: null,
      })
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
    const problem = await uploadNote(user.id, 'mine', folder.id, item.file, item.text)
    if (problem) {
      const text = problem === 'type' ? t('fileType') : problem === 'size' ? t('fileTooBig') : problem === 'quota' ? t('quotaFull') : problem === 'quota' ? t('quotaFull') : t('uploadFailed', { message: problem })
      patch(item.key, { state: 'ask', message: text })
      return
    }
    const learned = learnWords({ name: item.file.name, text: item.text }, folder)
    if (learned) await onLearn(folder.id, addKeywords(folder.keywords, learned))
    patch(item.key, { state: 'done', message: t('savedTo', { name: folder.name }) })
  }

  const name = (id: string) => folders.find((f) => f.id === id)?.name ?? ''

  return (
    <section className="space-y-3 rounded-2xl border border-line bg-glass p-5 backdrop-blur-md">
      <div className="flex items-center justify-between gap-3">
        <h2 className="text-lg font-bold">{t('smartUploadTitle')}</h2>
        <button
          type="button"
          disabled={reading || folders.length === 0}
          onClick={() => input.current?.click()}
          className={`${smallButton} disabled:opacity-50`}
        >
          {reading ? t('analysing') : t('chooseFiles')}
        </button>
        <input
          ref={input}
          type="file"
          multiple
          accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx,.ppt,.pptx,.txt"
          className="hidden"
          onChange={(e) => void pick(e.target.files)}
        />
      </div>
      <p className="text-xs text-mute">{folders.length === 0 ? t('smartNeedFolder') : t('smartUploadHint')}</p>

      <ul className="space-y-2">
        {items.map((i) => (
          <li key={i.key} className="space-y-2 rounded-xl border border-line bg-glass2 px-3 py-3">
            <p className="truncate text-sm font-semibold">{i.file.name}</p>
            {i.state === 'done' ? (
              <p className="text-sm text-mute">{i.message}</p>
            ) : (
              <>
                <p className="text-sm text-mute">
                  {i.sure ? t('looksLike', { name: name(i.choice) }) : i.choice ? t('notSureTop', { name: name(i.choice) }) : t('noMatch')}
                </p>
                <div className="flex flex-wrap items-center gap-2">
                  <select
                    value={i.choice}
                    onChange={(e) => patch(i.key, { choice: e.target.value })}
                    aria-label={t('whichFolder')}
                    className="min-w-0 flex-1 rounded-xl border border-line bg-glass px-3 py-2 text-sm text-ink"
                  >
                    <option value="">{t('whichFolder')}</option>
                    {i.ranked.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name}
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