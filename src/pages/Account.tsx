import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import InstallButton from '../components/InstallButton'
import Reveal from '../components/Reveal'
import { useLang } from '../i18n/langContext'
import { useAuth } from '../lib/authContext'
import { supabase } from '../lib/supabase'

const card = 'space-y-3 rounded-2xl border border-line bg-glass p-5 backdrop-blur-md'
const button = 'btn rounded-xl border border-line bg-glass2 px-4 py-2 text-sm font-semibold text-ink disabled:opacity-50'

/* Account: install the app, download all my data, delete my account. */
export default function Account() {
  const { t } = useLang()
  const { user, signOut } = useAuth()
  const navigate = useNavigate()
  const [busy, setBusy] = useState(false)
  const [typed, setTyped] = useState('')
  const [message, setMessage] = useState<string | null>(null)

  async function exportData() {
    if (!supabase) return
    setBusy(true)
    setMessage(null)
    const get = async (table: string) => (await supabase!.from(table).select('*')).data ?? []
    const data = {
      exportedAt: new Date().toISOString(),
      account: { email: user?.email },
      profile: await get('profiles'),
      folders: await get('folders'),
      notes: await get('notes'),
      tasks: await get('tasks'),
      aiAnswers: await get('ai_answers'),
      note: 'Your uploaded files are not inside this file. Only their names, folders and extracted text are.',
    }
    const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' }))
    const a = document.createElement('a')
    a.href = url
    a.download = 'studyflow-my-data.json'
    a.click()
    URL.revokeObjectURL(url)
    setBusy(false)
  }

  async function deleteAccount() {
    if (!supabase || typed.trim() !== 'DELETE') return
    setBusy(true)
    setMessage(null)
    // 1. The stored files live in Storage, so they are removed first.
    const { data, error } = await supabase.from('notes').select('file_path')
    if (error) {
      setBusy(false)
      setMessage(t('uploadFailed', { message: error.message }))
      return
    }
    const paths = (data ?? []).map((r: { file_path: string }) => r.file_path)
    for (let i = 0; i < paths.length; i += 100) await supabase.storage.from('notes').remove(paths.slice(i, i + 100))
    // 2. Then the account, which removes everything else with it.
    const { error: delError } = await supabase.rpc('delete_my_account')
    if (delError) {
      setBusy(false)
      setMessage(t('uploadFailed', { message: delError.message }))
      return
    }
    try {
      localStorage.removeItem('studyflow-focus')
    } catch {
      /* ignore */
    }
    await signOut()
    navigate('/', { replace: true })
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5 pt-4">
      <Reveal type="fade-down">
        <h1 className="text-3xl font-bold">{t('accountTitle')}</h1>
        <p className="mt-1 text-mute">{user?.email}</p>
      </Reveal>

      <section className={card}>
        <h2 className="text-lg font-bold">{t('installTitle')}</h2>
        <p className="text-sm text-mute">{t('installHint')}</p>
        <InstallButton />
      </section>

      <section className={card}>
        <h2 className="text-lg font-bold">{t('exportTitle')}</h2>
        <p className="text-sm text-mute">{t('exportHint')}</p>
        <button type="button" disabled={busy} onClick={() => void exportData()} className={button}>{t('exportButton')}</button>
      </section>

      <section className={card}>
        <h2 className="text-lg font-bold text-red-400">{t('deleteTitle')}</h2>
        <p className="text-sm text-mute">{t('deleteHint')}</p>
        <input value={typed} onChange={(e) => setTyped(e.target.value)} placeholder={t('deleteType')} aria-label={t('deleteType')} className="w-full rounded-xl border border-line bg-glass2 px-3 py-2 text-sm text-ink outline-none focus:border-ink" />
        <button type="button" disabled={busy || typed.trim() !== 'DELETE'} onClick={() => void deleteAccount()} className={`${button} text-red-400`}>{t('deleteButton')}</button>
        {message && <p className="text-sm text-red-400">{message}</p>}
      </section>

      <Link to="/privacy" className="text-sm text-mute hover:text-ink">{t('privTitle')} →</Link>
    </div>
  )
}