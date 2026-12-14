import { notify } from '../lib/toast'
import { useState } from 'react'
import Reveal from '../components/Reveal'
import { useLang } from '../i18n/langContext'
import { extractText } from '../lib/extractText'
import { supabase } from '../lib/supabase'
import { useFolders } from '../lib/useFolders'
import { Link } from 'react-router-dom'

type Row = { id: string; section: string; subject: string; file_name: string; file_path: string; content: string | null }

/* Where a note lives, in words, for the result list. */
const WHERE: Record<string, string> = { mine: 'My Subjects', anna: 'Anna University', bdu: 'Bharathidasan University' }

function snippet(content: string | null, q: string): string {
  if (!content) return ''
  const at = content.toLowerCase().indexOf(q.toLowerCase())
  if (at < 0) return ''
  const from = Math.max(0, at - 60)
  return `${from > 0 ? '…' : ''}${content.slice(from, at + q.length + 100).replace(/\s+/g, ' ')}…`
}

/* Search across every note: the file name and the text inside it. */
export default function Search() {
  const { t } = useLang()
  const { folders } = useFolders()
  const [q, setQ] = useState('')
  const [asked, setAsked] = useState('')
  const [rows, setRows] = useState<Row[] | null>(null)
  const [busy, setBusy] = useState(false)
  const [message, setMessage] = useState<string | null>(null)

  async function run() {
    const term = q.trim().replace(/[%_",\\]/g, ' ').trim()
    if (term.length < 2 || !supabase) return
    setBusy(true)
    setMessage(null)
    const { data, error } = await supabase
      .from('notes')
      .select('id,section,subject,file_name,file_path,content')
      .or(`file_name.ilike."%${term}%",content.ilike."%${term}%"`)
      .limit(40)
    setBusy(false)
    if (error) {
      setMessage(t('uploadFailed', { message: error.message }))
      notify('fail', 'failed', { message: error.message })
    }
    else {
      setRows(data as Row[])
      setAsked(term)
    }
  }

  /* Notes uploaded before search existed have no saved text. Read a few at a time. */
  async function indexOld() {
    if (!supabase) return
    setBusy(true)
    setMessage(null)
    const { data } = await supabase.from('notes').select('id,file_name,file_path').is('content', null).limit(15)
    let done = 0
    for (const n of (data ?? []) as { id: string; file_name: string; file_path: string }[]) {
      const file = await supabase.storage.from('notes').download(n.file_path)
      const text = file.data ? await extractText(new File([file.data], n.file_name, { type: file.data.type })) : ''
      await supabase.from('notes').update({ content: text }).eq('id', n.id)
      done++
    }
    setBusy(false)
    setMessage(done === 0 ? t('indexNothing') : t('indexDone', { count: String(done) }))
    if (done > 0) notify('ok', 'indexed', { count: done })
  }

  async function open(r: Row) {
    if (!supabase) return
    const tab = window.open('about:blank', '_blank') // opened first so the browser does not block it
    const { data } = await supabase.storage.from('notes').createSignedUrl(r.file_path, 120)
    if (data?.signedUrl && tab) tab.location.href = data.signedUrl
    else tab?.close()
  }

  const where = (r: Row) => (r.section === 'mine' ? (folders?.find((f) => f.id === r.subject)?.name ?? WHERE.mine) : `${WHERE[r.section] ?? r.section} · ${r.subject}`)

  return (
    <div className="mx-auto max-w-2xl space-y-5 pt-4">
      <Reveal type="fade-down">
        <h1 className="text-3xl font-bold">{t('searchTitle')}</h1>
        <p className="mt-1 text-mute">{t('searchHint')}</p>
      </Reveal>

      <div className="flex gap-2">
        <input
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') void run()
          }}
          placeholder={t('searchNotesPlaceholder')}
          aria-label={t('searchNotesPlaceholder')}
          className="min-w-0 flex-1 rounded-xl border border-line bg-glass2 px-4 py-3 text-ink outline-none focus:border-ink"
        />
        <button type="button" disabled={busy || q.trim().length < 2} onClick={() => void run()} className="btn rounded-xl border border-line bg-glass2 px-4 py-3 font-semibold text-ink disabled:opacity-50">
          {t('searchGo')}
        </button>
      </div>

      {message && <p className="text-sm text-mute">{message}</p>}
      {busy && <p className="text-sm text-mute">{t('loading')}</p>}
      {rows && rows.length === 0 && <p className="text-sm text-mute">{t('noProgramme')}</p>}

      <ul className="space-y-2">
        {rows?.map((r) => (
          <li key={r.id} className="space-y-1 rounded-xl border border-line bg-glass px-4 py-3 backdrop-blur-md">
            <button type="button" onClick={() => void open(r)} className="block w-full truncate text-left font-semibold text-ink hover:underline">
              {r.file_name}
            </button>
            <p className="text-xs text-mute">{where(r)}</p>
            {snippet(r.content, asked) && <p className="text-sm text-mute">{snippet(r.content, asked)}</p>}
          </li>
        ))}
      </ul>

      <div className="space-y-1 rounded-2xl border border-line bg-glass p-4 backdrop-blur-md">
        <p className="text-sm text-mute">{t('indexHint')}</p>
        <button type="button" disabled={busy} onClick={() => void indexOld()} className="btn rounded-xl border border-line bg-glass2 px-4 py-2 text-sm font-semibold text-ink disabled:opacity-50">
          {t('indexOld')}
        </button>
      </div>
      <Link to="/subjects" className="backlink text-sm text-mute hover:text-ink">← {t('backToSubjects')}</Link>
    </div>
  )
}