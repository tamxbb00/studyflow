import { notify } from '../lib/toast'
import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import InstallButton from '../components/InstallButton'
import Reveal from '../components/Reveal'
import { useLang } from '../i18n/langContext'
import { useAuth } from '../lib/authContext'
import { supabase } from '../lib/supabase'
import { useProfile } from '../lib/useProfile'
import type { Key } from '../i18n/translations'

const LEVEL_CARD: Record<string, Key> = { '10': 'card10', '11': 'card11', '12': 'card12', anna: 'cardAnna', bdu: 'cardBdu' }

const card = 'space-y-3 rounded-2xl border border-line bg-glass p-5 backdrop-blur-md'
const button = 'btn rounded-xl border border-line bg-glass2 px-4 py-2 text-sm font-semibold text-ink disabled:opacity-50'

/* Account: install the app, download all my data, delete my account. */
export default function Account() {
  const { t, lang } = useLang()
  const { user, signOut } = useAuth()
  const { profile } = useProfile()
  const tx = (en: string, ta: string) => (lang === 'ta' ? ta : en)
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

  /* Opens the sign-up questions again, so the class or programme can be changed. Notes and folders are not touched. */
  async function redoSignUp() {
    if (!supabase || !user) return
    if (!window.confirm(tx('Your sign-up questions will be asked again. Your notes and folders stay.', 'உங்கள் பதிவுக் கேள்விகள் மீண்டும் கேட்கப்படும். உங்கள் குறிப்புகளும் கோப்புறைகளும் அப்படியே இருக்கும்.'))) return
    setBusy(true)
    const { error } = await supabase.from('profiles').update({ onboarding_done: false }).eq('id', user.id)
    setBusy(false)
    if (error) { setMessage(t('uploadFailed', { message: error.message })); notify('fail', 'failed', { message: error.message }) }
    else navigate('/welcome', { replace: true })
  }

  async function deleteAccount() {
    if (!supabase || typed.trim() !== 'DELETE') return
    setBusy(true)
    setMessage(null)
    // 1. The stored files live in Storage, so they are removed first.
    const { data, error } = await supabase.from('notes').select('file_path')
    if (error) {
      setBusy(false)
      { setMessage(t('uploadFailed', { message: error.message })); notify('fail', 'failed', { message: error.message }) }
      return
    }
    const paths = (data ?? []).map((r: { file_path: string }) => r.file_path)
    for (let i = 0; i < paths.length; i += 100) await supabase.storage.from('notes').remove(paths.slice(i, i + 100))
    // 2. Then the account, which removes everything else with it.
    const { error: delError } = await supabase.rpc('delete_my_account')
    if (delError) {
      setBusy(false)
      { setMessage(t('uploadFailed', { message: delError.message })); notify('fail', 'failed', { message: delError.message }) }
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
        <h2 className="text-lg font-bold">{tx('My class or programme', 'என் வகுப்பு அல்லது படிப்பு')}</h2>
        <p className="text-sm text-mute">
          {tx('Saved at sign-up:', 'பதிவின்போது சேமித்தது:')}{' '}
          <span className="font-semibold text-ink">{LEVEL_CARD[String(profile?.answers?.level ?? '')] ? t(LEVEL_CARD[String(profile?.answers?.level)]) : '–'}</span>
        </p>
        <p className="text-sm text-mute">{tx('The "Your class" tag on the dashboard follows this. If it is wrong, redo the sign-up questions.', 'டாஷ்போர்டில் உள்ள "உங்கள் வகுப்பு" குறி இதைப் பின்பற்றும். தவறாக இருந்தால் பதிவுக் கேள்விகளை மீண்டும் நிரப்புங்கள்.')}</p>
        <button type="button" disabled={busy} onClick={() => void redoSignUp()} className={button}>{tx('Change my class', 'என் வகுப்பை மாற்று')}</button>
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

      <Link to="/privacy" className="backlink text-sm text-mute hover:text-ink">{t('privTitle')} →</Link>
    </div>
  )
}