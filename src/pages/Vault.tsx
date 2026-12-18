import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Reveal from '../components/Reveal'
import { useM, type MT } from '../i18n/more'
import { notify } from '../lib/toast'
import { addVaultFile, createVault, deleteVaultFile, isUnlocked, listVault, lockVault, openVaultFile, resetVault, unlockVault, vaultState, VAULT_MIN_PASS, type VaultFile } from '../lib/vault'
import PasteButton from '../components/PasteButton'

const box = 'space-y-3 rounded-2xl border border-line bg-glass p-5 backdrop-blur-md'
const field = 'w-full rounded-xl border border-line bg-glass2 px-3 py-2 text-sm text-ink'
const button = 'btn rounded-xl border border-line bg-glass2 px-4 py-2 text-sm font-semibold disabled:opacity-50'
const kb = (n: number): string => (n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`)

const why = (m: MT, p: string): string => (p === 'size' ? m('vSize') : p === 'full' ? m('vFull') : p)

/* The private vault: set a passphrase, then add files that are locked in the browser before upload. */
export default function Vault() {
  const m = useM()
  const [state, setState] = useState<'loading' | 'none' | 'locked' | 'open' | 'setup' | 'error'>('loading')
  const [pass, setPass] = useState('')
  const [pass2, setPass2] = useState('')
  const [problem, setProblem] = useState<string | null>(null)
  const [files, setFiles] = useState<VaultFile[]>([])
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    let off = false
    void (async () => {
      if (isUnlocked()) {
        const list = await listVault()
        if (!off) {
          setFiles(list)
          setState('open')
        }
        return
      }
      const s = await vaultState()
      if (!off) setState(s ?? 'error')
    })()
    return () => {
      off = true
    }
  }, [])

  async function enter(action: 'create' | 'unlock') {
    setProblem(null)
    if (action === 'create') {
      if (pass.length < VAULT_MIN_PASS) return void setProblem(m('vShort'))
      if (pass !== pass2) return void setProblem(m('vMismatch'))
    }
    setBusy(true)
    const err = action === 'create' ? await createVault(pass) : await unlockVault(pass)
    if (err) {
      setBusy(false)
      return void setProblem(err === 'wrong' ? m('vWrong') : err === 'short' ? m('vShort') : err)
    }
    setPass('')
    setPass2('')
    setFiles(await listVault())
    setBusy(false)
    setState('open')
  }

  async function add(list: FileList | null) {
    if (!list || list.length === 0) return
    setBusy(true)
    setProblem(null)
    for (const f of Array.from(list)) {
      const err = await addVaultFile(f)
      if (err) {
        setProblem(why(m, err))
        break
      }
    }
    setFiles(await listVault())
    setBusy(false)
  }

  async function open(f: VaultFile) {
    if (!(await openVaultFile(f))) notify('fail', 'failed', { message: m('vOpenFail') })
  }

  async function remove(f: VaultFile) {
    if (!window.confirm(m('vSure'))) return
    const err = await deleteVaultFile(f)
    if (err) notify('fail', 'failed', { message: err })
    setFiles(await listVault())
  }

  async function reset() {
    if (!window.confirm(m('vSure'))) return
    const err = await resetVault()
    if (err) return void notify('fail', 'failed', { message: err })
    setFiles([])
    setState('none')
  }

  function lock() {
    lockVault()
    setFiles([])
    setState('locked')
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5 pt-4">
      <Link to="/dashboard" className="backlink text-sm text-mute hover:text-ink">{m('vBack')}</Link>
      <Reveal type="fade-down">
        <h1 className="text-3xl font-bold">{m('vTitle')}</h1>
        <p className="mt-1 text-mute">{m('vSub')}</p>
      </Reveal>

      {(state === 'setup' || state === 'error') && <p role="alert" className="rounded-xl border border-line bg-glass p-3 text-sm text-red-400">{m('vNeedSetup')}</p>}

      {state === 'none' && (
        <form className={box} onSubmit={(e) => { e.preventDefault(); void enter('create') }}>
          <h2 className="text-lg font-bold">{m('vSetupTitle')}</h2>
          <p className="text-sm text-mute">{m('vSetupNote')}</p>
          <input type="password" value={pass} onChange={(e) => setPass(e.target.value)} placeholder={m('vPass')} aria-label={m('vPass')} autoComplete="new-password" className={field} />
          <input type="password" value={pass2} onChange={(e) => setPass2(e.target.value)} placeholder={m('vPass2')} aria-label={m('vPass2')} autoComplete="new-password" className={field} />
          {problem && <p role="alert" className="text-sm text-red-400">{problem}</p>}
          <button type="submit" disabled={busy} className={button}>{m('vCreate')}</button>
        </form>
      )}

      {state === 'locked' && (
        <>
          <form className={box} onSubmit={(e) => { e.preventDefault(); void enter('unlock') }}>
            <h2 className="text-lg font-bold">{m('vUnlockTitle')}</h2>
            <input type="password" value={pass} onChange={(e) => setPass(e.target.value)} placeholder={m('vPass')} aria-label={m('vPass')} autoComplete="current-password" className={field} />
            {problem && <p role="alert" className="text-sm text-red-400">{problem}</p>}
            <button type="submit" disabled={busy || !pass} className={button}>{m('vUnlock')}</button>
          </form>
          <section className={box}>
            <h2 className="text-sm font-semibold">{m('vForgot')}</h2>
            <p className="text-xs text-mute">{m('vResetNote')}</p>
            <button type="button" onClick={() => void reset()} className={`${button} text-red-400`}>{m('vReset')}</button>
          </section>
        </>
      )}

      {state === 'open' && (
        <section className={box}>
          <div className="flex flex-wrap items-center gap-2">
            <label className={`${button} inline-block cursor-pointer`}>
              {busy ? m('vAdding') : m('vAdd')}
              <input type="file" multiple className="sr-only" disabled={busy} onChange={(e) => { void add(e.target.files); e.target.value = '' }} />
            </label>
            <PasteButton accept="" disabled={busy} className={button} onFiles={(f) => void add(f)} />
            <button type="button" onClick={lock} className={button}>{m('vLock')}</button>
          </div>
          {problem && <p role="alert" className="text-sm text-red-400">{problem}</p>}
          {files.length === 0 && <p className="text-sm text-mute">{m('vEmpty')}</p>}
          <ul className="space-y-2">
            {files.map((f) => (
              <li key={f.id} className="flex items-center gap-2 rounded-xl border border-line bg-glass2 px-3 py-2 text-sm">
                <span className="min-w-0 flex-1"><span className="block break-words font-semibold">{f.name}</span><span className="block text-xs text-mute">{kb(f.size)}</span></span>
                <button type="button" onClick={() => void open(f)} className="shrink-0 text-xs underline">{m('vOpen')}</button>
                <button type="button" onClick={() => void remove(f)} aria-label={`${m('vDelete')} ${f.name}`} className="shrink-0 text-mute hover:text-ink">✕</button>
              </li>
            ))}
          </ul>
          <p className="text-xs text-mute">{m('vLimits')}</p>
        </section>
      )}
    </div>
  )
}