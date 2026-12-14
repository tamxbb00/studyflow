import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Reveal from '../components/Reveal'
import { useM } from '../i18n/more'
import { loadAdmin, resolveReport, useIsAdmin, type AdminReport, type Overview, type UsageRow } from '../lib/admin'
import { notify } from '../lib/toast'

const box = 'space-y-3 rounded-2xl border border-line bg-glass p-5 backdrop-blur-md'
const button = 'btn rounded-xl border border-line bg-glass2 px-3 py-1.5 text-xs font-semibold'
const DAYS = 14

/* The owner page: AI use per day and the reports classmates sent. Only people in the app_admins table can open it. */
export default function Admin() {
  const m = useM()
  const isAdmin = useIsAdmin()
  const [usage, setUsage] = useState<UsageRow[]>([])
  const [reports, setReports] = useState<AdminReport[]>([])
  const [overview, setOverview] = useState<Overview | null>(null)
  const [failed, setFailed] = useState(false)

  const [tick, setTick] = useState(0)
  const load = useCallback(() => setTick((n) => n + 1), [])

  useEffect(() => {
    if (!isAdmin) return
    let off = false
    void loadAdmin(DAYS).then((r) => {
      if (off) return
      if (!r) return void setFailed(true)
      setFailed(false)
      setUsage(r.usage)
      setReports(r.reports)
      setOverview(r.overview)
    })
    return () => {
      off = true
    }
  }, [isAdmin, tick])

  const days = useMemo(() => {
    const map = new Map<string, { calls: number; students: number; kinds: string[] }>()
    for (const u of usage) {
      const d = map.get(u.day) ?? { calls: 0, students: 0, kinds: [] }
      d.calls += u.calls
      d.students = Math.max(d.students, u.students)
      d.kinds.push(`${u.bucket}: ${u.calls}`)
      map.set(u.day, d)
    }
    return [...map.entries()].sort((a, b) => b[0].localeCompare(a[0]))
  }, [usage])
  const total = days.reduce((s, [, d]) => s + d.calls, 0)
  const peak = Math.max(1, ...days.map(([, d]) => d.calls))

  async function done(id: string) {
    if (await resolveReport(id)) load()
    else notify('fail', 'failed', { message: 'report' })
  }

  if (isAdmin === undefined) return null
  if (!isAdmin) {
    return (
      <div className="mx-auto max-w-2xl space-y-4 pt-4">
        <p className={box}>{m('aDenied')}</p>
        <p className="text-xs text-mute">{m('aMakeOwner')}</p>
        <pre className="overflow-x-auto rounded-xl border border-line bg-glass2 p-3 text-xs">{"insert into public.app_admins\nselect id from auth.users where email = 'you@example.com'\non conflict do nothing;"}</pre>
      </div>
    )
  }

  const stat = (label: string, v: number | undefined) => (
    <div className="rounded-xl border border-line bg-glass2 p-3"><p className="text-xl font-bold">{v ?? '—'}</p><p className="text-xs text-mute">{label}</p></div>
  )

  return (
    <div className="mx-auto max-w-3xl space-y-5 pt-4">
      <Link to="/dashboard" className="backlink text-sm text-mute hover:text-ink">{m('vBack')}</Link>
      <Reveal type="fade-down">
        <h1 className="text-3xl font-bold">{m('aTitle')}</h1>
        <p className="mt-1 text-mute">{m('aSub')}</p>
      </Reveal>
      {failed && <p role="alert" className="rounded-xl border border-line bg-glass p-3 text-sm text-red-400">{m('aLoadFail')}</p>}

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {stat(m('aStudents'), overview?.students)}
        {stat(m('aGroups'), overview?.groups)}
        {stat(m('aFiles'), overview?.group_files)}
        {stat(m('aOpenReports'), overview?.open_reports)}
      </div>

      <section className={box}>
        <h2 className="text-lg font-bold">{m('aUsage')} · {m('aDays', { n: DAYS })}</h2>
        <p className="text-sm text-mute">{m('aTotalCalls')}: <b className="text-ink">{total}</b></p>
        {days.length === 0 && <p className="text-sm text-mute">{m('aNoUsage')}</p>}
        <ul className="space-y-2">
          {days.map(([day, d]) => (
            <li key={day} className="space-y-1 text-sm">
              <div className="flex items-center justify-between gap-2"><span className="font-mono text-xs">{day}</span><span>{d.calls} {m('aCalls')} · {d.students} {m('aPeople')}</span></div>
              <div className="h-2 rounded-full bg-glass2"><div className="h-2 rounded-full bg-ink" style={{ width: `${Math.max(3, (d.calls / peak) * 100)}%` }} /></div>
              <p className="text-xs text-mute">{d.kinds.join(' · ')}</p>
            </li>
          ))}
        </ul>
        <p className="text-xs text-mute">{m('aFree')}</p>
      </section>

      <section className={box}>
        <h2 className="text-lg font-bold">{m('aReports')}</h2>
        {reports.length === 0 && <p className="text-sm text-mute">{m('aNoReports')}</p>}
        <ul className="space-y-2">
          {reports.map((r) => (
            <li key={r.id} className={`space-y-1 rounded-xl border border-line bg-glass2 p-3 text-sm ${r.status === 'done' ? 'opacity-60' : ''}`}>
              <p className="break-words font-semibold">{r.is_file ? m('aFileOf', { name: r.target_name, group: r.group_name }) : m('aGroupOf', { group: r.group_name })}</p>
              <p className="text-xs text-mute">{r.reason} · {new Date(r.created_at).toLocaleDateString()}</p>
              {r.note && <p className="break-words text-xs">{r.note}</p>}
              {r.status === 'open' ? <button type="button" onClick={() => void done(r.id)} className={button}>{m('aMarkDone')}</button> : <p className="text-xs">{m('aDone')}</p>}
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}