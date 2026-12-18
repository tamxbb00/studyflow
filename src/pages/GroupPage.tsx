import { useEffect, useMemo, useState } from 'react'
import { Link, Navigate, useNavigate, useParams } from 'react-router-dom'
import Reveal from '../components/Reveal'
import { useX } from '../i18n/extra'
import { useM } from '../i18n/more'
import ReportBox from '../components/ReportBox'
import { useAuth } from '../lib/authContext'
import { addGroupFile, deleteGroup, deleteGroupFile, markGroupSeen, openGroupFile, prettyCode, removeMember, shareFolder, useGroup, type GroupFile } from '../lib/groups'
import { useFolders } from '../lib/useFolders'
import { ALLOWED } from '../lib/useNotes'
import { notify } from '../lib/toast'
import { groupProblemText } from '../lib/groupText'
import PasteButton from '../components/PasteButton'

const box = 'space-y-3 rounded-2xl border border-line bg-glass p-5 backdrop-blur-md'
const field = 'min-w-0 flex-1 rounded-xl border border-line bg-glass2 px-3 py-2 text-sm text-ink'
const button = 'btn rounded-xl border border-line bg-glass2 px-4 py-2 text-sm font-semibold disabled:opacity-50'
const kb = (n: number): string => (n >= 1048576 ? `${(n / 1048576).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`)

/* One class group: invite code, files by folder, upload, sharing one of your own folders, and members. */
export default function GroupPage() {
  const { id = '' } = useParams()
  const x = useX()
  const m = useM()
  const nav = useNavigate()
  const { user } = useAuth()
  const { group, members, files, reload } = useGroup(id)
  const { folders } = useFolders()
  const [folder, setFolder] = useState('General')
  const [shareId, setShareId] = useState('')
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)
  const [reporting, setReporting] = useState<{ fileId: string | null; name: string } | null>(null)

  /* Opening the group clears its "new" counter. */
  useEffect(() => {
    if (group) void markGroupSeen(group.id)
  }, [group])

  const grouped = useMemo(() => {
    const m = new Map<string, GroupFile[]>()
    for (const f of files) m.set(f.folder, [...(m.get(f.folder) ?? []), f])
    return [...m.entries()].sort((a, b) => a[0].localeCompare(b[0]))
  }, [files])

  if (group === undefined) return null
  if (group === null || !user) return <Navigate to="/groups" replace />
  const isOwner = group.owner_id === user.id

  async function upload(list: FileList | null) {
    if (!list || list.length === 0) return
    setBusy(true)
    setProblem(null)
    let done = 0
    for (const file of Array.from(list)) {
      const p = await addGroupFile(id, folder, file, file.name)
      if (p) {
        setProblem(groupProblemText(x, p))
        break
      }
      done++
    }
    setBusy(false)
    if (done > 0) notify('ok', 'uploaded')
    reload()
  }

  async function share() {
    const f = folders?.find((y) => y.id === shareId)
    if (!f) return
    setBusy(true)
    setProblem(null)
    const r = await shareFolder(id, f.name, f.id)
    setBusy(false)
    if (r.problem) setProblem(groupProblemText(x, r.problem))
    else if (r.copied === 0) setProblem(x('gShareNone'))
    else notify('ok', 'saved')
    reload()
  }

  async function copyCode() {
    try {
      await navigator.clipboard.writeText(group?.code ?? '')
      setProblem(null)
      notify('ok', 'saved')
    } catch {
      /* the code is shown on the page; it can be copied by hand */
    }
  }

  async function open(f: GroupFile) {
    if (!(await openGroupFile(f.file_path))) notify('fail', 'failed', { message: f.file_name })
  }

  async function removeFile(f: GroupFile) {
    const err = await deleteGroupFile(f)
    if (err) notify('fail', 'failed', { message: err })
    else notify('ok', 'deleted')
    reload()
  }

  async function kick(uid: string) {
    if (!window.confirm(x('gSure'))) return
    const err = await removeMember(id, uid)
    if (err) notify('fail', 'failed', { message: err })
    reload()
  }

  async function leaveOrDelete() {
    if (!window.confirm(x('gSure')) || !user) return
    const err = isOwner ? await deleteGroup(id) : await removeMember(id, user.id)
    if (err) return void notify('fail', 'failed', { message: err })
    nav('/groups', { replace: true })
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5 pt-4">
      <Link to="/groups" className="backlink text-sm text-mute hover:text-ink">{x('gBack')}</Link>
      <Reveal type="fade-down">
        <h1 className="break-words text-3xl font-bold">{group.name}</h1>
      </Reveal>

      <section className={box}>
        <p className="text-sm font-semibold">{x('gCode')}</p>
        <div className="flex flex-wrap items-center gap-3">
          <span className="select-all rounded-xl border border-line bg-glass2 px-4 py-2 font-mono text-xl font-bold tracking-widest">{prettyCode(group.code)}</span>
          <button type="button" onClick={() => void copyCode()} className={button}>{x('gCopy')}</button>
        </div>
        <p className="text-xs text-mute">{x('gCodeNote')}</p>
      </section>

      {reporting && <ReportBox groupId={id} fileId={reporting.fileId} name={reporting.name} onClose={() => setReporting(null)} />}

      <section className={box}>
        <h2 className="text-lg font-bold">{x('gFiles')}</h2>
        {files.length === 0 && <p className="text-sm text-mute">{x('gNoFiles')}</p>}
        {grouped.map(([name, list]) => (
          <div key={name} className="space-y-2">
            <h3 className="text-sm font-semibold">{name}</h3>
            <ul className="space-y-2">
              {list.map((f) => (
                <li key={f.id} className="flex items-center gap-2 rounded-xl border border-line bg-glass2 px-3 py-2 text-sm">
                  <button type="button" onClick={() => void open(f)} className="min-w-0 flex-1 text-left">
                    <span className="block break-words font-semibold underline">{f.file_name}</span>
                    <span className="block text-xs text-mute">{kb(f.file_size)}{f.uploader_name ? ` · ${x('gBy', { name: f.uploader_name })}` : ''}</span>
                  </button>
                  {f.uploaded_by !== user.id && (
                    <button type="button" onClick={() => setReporting({ fileId: f.id, name: f.file_name })} aria-label={`${m('mReport')} ${f.file_name}`} className="shrink-0 text-xs text-mute underline">{m('mReport')}</button>
                  )}
                  {(isOwner || f.uploaded_by === user.id) && (
                    <button type="button" onClick={() => void removeFile(f)} aria-label={`${x('gDelete')} ${f.file_name}`} className="shrink-0 text-mute hover:text-ink">✕</button>
                  )}
                </li>
              ))}
            </ul>
          </div>
        ))}
      </section>

      <section className={box}>
        <h2 className="text-lg font-bold">{x('gUpload')}</h2>
        <label className="block space-y-1 text-sm font-semibold">
          {x('gFolder')}
          <input value={folder} onChange={(e) => setFolder(e.target.value)} placeholder={x('gFolderPh')} maxLength={60} className={`${field} w-full font-normal`} />
        </label>
        <label className={`${button} inline-block cursor-pointer`}>
          {x('gUpload')}
          <input type="file" multiple className="sr-only" disabled={busy} accept={ALLOWED.map((e) => `.${e}`).join(',')} onChange={(e) => { void upload(e.target.files); e.target.value = '' }} />
        </label>
        <PasteButton accept={ALLOWED.map((e) => `.${e}`).join(',')} disabled={busy} className={`${button} ml-2`} onFiles={(f) => void upload(f)} />

        <h2 className="pt-2 text-lg font-bold">{x('gShare')}</h2>
        <p className="text-xs text-mute">{x('gShareHint')}</p>
        <div className="flex gap-2">
          <select value={shareId} onChange={(e) => setShareId(e.target.value)} aria-label={x('gShare')} className={field}>
            <option value="">—</option>
            {folders?.map((f) => <option key={f.id} value={f.id}>{f.name}</option>)}
          </select>
          <button type="button" onClick={() => void share()} disabled={busy || !shareId} className={button}>{x('gShareBtn')}</button>
        </div>
        {problem && <p role="alert" className="text-sm text-red-400">{problem}</p>}
        <p className="text-xs text-mute">{x('gPrivacy')}</p>
      </section>

      <section className={box}>
        <h2 className="text-lg font-bold">{x('gMembersTitle')} ({members.length})</h2>
        <ul className="space-y-2">
          {members.map((m) => (
            <li key={m.user_id} className="flex items-center justify-between gap-2 rounded-xl border border-line bg-glass2 px-3 py-2 text-sm">
              <span className="break-words">{m.member_name || '—'}{m.role === 'owner' ? ` (${x('gOwner')})` : ''}{m.user_id === user.id ? ' ★' : ''}</span>
              {isOwner && m.user_id !== user.id && <button type="button" onClick={() => void kick(m.user_id)} className="shrink-0 text-xs text-mute underline">{x('gRemove')}</button>}
            </li>
          ))}
        </ul>
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => void leaveOrDelete()} className={`${button} text-red-400`}>{isOwner ? x('gDeleteGroup') : x('gLeave')}</button>
          {!isOwner && <button type="button" onClick={() => setReporting({ fileId: null, name: group.name })} className={button}>{m('mReportGroup')}</button>}
        </div>
      </section>
    </div>
  )
}