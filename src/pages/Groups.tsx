import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import Reveal from '../components/Reveal'
import { useX } from '../i18n/extra'
import { useM } from '../i18n/more'
import { groupProblemText } from '../lib/groupText'
import { createGroup, firstName, joinGroup, useGroups, useNewCounts } from '../lib/groups'
import { useProfile } from '../lib/useProfile'

const box = 'space-y-3 rounded-2xl border border-line bg-glass p-5 backdrop-blur-md'
const field = 'min-w-0 flex-1 rounded-xl border border-line bg-glass2 px-3 py-2 text-sm text-ink'
const button = 'btn rounded-xl border border-line bg-glass2 px-4 py-2 text-sm font-semibold disabled:opacity-50'

/* Class groups: the list, creating a group, and joining with an invite code. */
export default function Groups() {
  const x = useX()
  const m = useM()
  const { counts, total } = useNewCounts()
  const nav = useNavigate()
  const { profile } = useProfile()
  const { groups, error, reload } = useGroups()
  const [name, setName] = useState('')
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)
  const me = firstName(profile?.full_name)

  async function create() {
    if (!name.trim()) return
    setBusy(true)
    setProblem(null)
    const r = await createGroup(name, me)
    setBusy(false)
    if (r.problem) return void setProblem(groupProblemText(x, r.problem))
    setName('')
    reload()
    if (r.id) nav(`/groups/${r.id}`)
  }

  async function join() {
    if (!code.trim()) return
    setBusy(true)
    setProblem(null)
    const r = await joinGroup(code, me)
    setBusy(false)
    if (r.problem) return void setProblem(groupProblemText(x, r.problem))
    setCode('')
    reload()
    if (r.id) nav(`/groups/${r.id}`)
  }

  return (
    <div className="mx-auto max-w-2xl space-y-5 pt-4">
      <Reveal type="fade-down">
        <h1 className="text-3xl font-bold">{x('gTitle')}</h1>
        <p className="mt-1 text-mute">{x('gSub')}</p>
      </Reveal>

      {total > 0 && <p role="status" className="rounded-xl border border-ink bg-glass p-3 text-sm font-semibold">{m('mNewInGroups', { n: total })}</p>}
      {error === 'setup' && <p role="alert" className="rounded-xl border border-line bg-glass p-3 text-sm text-red-400">{x('gNeedSetup')}</p>}

      <section className={box}>
        <h2 className="text-lg font-bold">{x('gJoin')}</h2>
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); void join() }}>
          <input value={code} onChange={(e) => setCode(e.target.value)} placeholder={x('gCodePh')} aria-label={x('gCodePh')} maxLength={20} autoCapitalize="characters" className={`${field} uppercase`} />
          <button type="submit" disabled={busy || !code.trim()} className={button}>{x('gJoinBtn')}</button>
        </form>
        <h2 className="pt-2 text-lg font-bold">{x('gNew')}</h2>
        <form className="flex gap-2" onSubmit={(e) => { e.preventDefault(); void create() }}>
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder={x('gNamePh')} aria-label={x('gNamePh')} maxLength={60} className={field} />
          <button type="submit" disabled={busy || !name.trim()} className={button}>{x('gCreate')}</button>
        </form>
        {problem && <p role="alert" className="text-sm text-red-400">{problem}</p>}
        <p className="text-xs text-mute">{x('gPrivacy')}</p>
      </section>

      <section className={box}>
        <h2 className="text-lg font-bold">{x('gMine')}</h2>
        {groups && groups.length === 0 && <p className="text-sm text-mute">{x('gNone')}</p>}
        <ul className="space-y-2">
          {groups?.map((g) => (
            <li key={g.id}>
              <Link to={`/groups/${g.id}`} className="btn flex items-center justify-between gap-3 rounded-xl border border-line bg-glass2 px-3 py-3 text-ink">
                <span className="min-w-0">
                  <span className="block break-words font-semibold">{g.name}</span>
                  <span className="block text-xs text-mute">{x('gMembers', { n: g.members })}</span>
                </span>
                <span className="flex shrink-0 items-center gap-2 text-sm">
                  {(counts.get(g.id) ?? 0) > 0 && <span className="rounded-full border border-ink bg-glass px-2 py-0.5 text-xs font-semibold">{m('mNewBadge', { n: counts.get(g.id) ?? 0 })}</span>}
                  {x('gOpen')} →
                </span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}