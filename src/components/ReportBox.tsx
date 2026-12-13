import { useState } from 'react'
import { useM } from '../i18n/more'
import { reportItem, type ReportReason } from '../lib/groups'
import { notify } from '../lib/toast'

const field = 'w-full rounded-xl border border-line bg-glass2 px-3 py-2 text-sm text-ink'
const button = 'btn rounded-xl border border-line bg-glass2 px-4 py-2 text-sm font-semibold disabled:opacity-50'

/* A small form to report a group file or a whole group to the site owner. */
export default function ReportBox({ groupId, fileId, name, onClose }: { groupId: string; fileId: string | null; name: string; onClose: () => void }) {
  const m = useM()
  const [reason, setReason] = useState<ReportReason>('wrong')
  const [note, setNote] = useState('')
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)

  async function send() {
    setBusy(true)
    const p = await reportItem(groupId, fileId, reason, note)
    setBusy(false)
    if (p === 'too_many_reports') return void setProblem(m('mReportTooMany'))
    if (p) return void setProblem(p)
    notify('ok', 'saved')
    onClose()
  }

  const reasons: [ReportReason, string][] = [['wrong', m('mReasonWrong')], ['copyright', m('mReasonCopyright')], ['abuse', m('mReasonAbuse')], ['other', m('mReasonOther')]]

  return (
    <form onSubmit={(e) => { e.preventDefault(); void send() }} className="space-y-2 rounded-xl border border-line bg-glass2 p-3" aria-label={m('mReportTitle')}>
      <p className="text-sm font-semibold">{m('mReportTitle')}: <span className="break-words font-normal">{name}</span></p>
      <fieldset className="space-y-1">
        <legend className="text-xs text-mute">{m('mReportWhat')}</legend>
        {reasons.map(([v, label]) => (
          <label key={v} className="flex items-center gap-2 text-sm"><input type="radio" name="reason" checked={reason === v} onChange={() => setReason(v)} />{label}</label>
        ))}
      </fieldset>
      <textarea value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} rows={2} placeholder={m('mReportNote')} aria-label={m('mReportNote')} className={field} />
      {problem && <p role="alert" className="text-sm text-red-400">{problem}</p>}
      <div className="flex gap-2">
        <button type="submit" disabled={busy} className={button}>{m('mReportSend')}</button>
        <button type="button" onClick={onClose} className={button}>{m('mReportCancel')}</button>
      </div>
    </form>
  )
}