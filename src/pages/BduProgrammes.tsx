import { useState } from 'react'
import { Link } from 'react-router-dom'
import Reveal from '../components/Reveal'
import { MyProgrammeCard } from '../components/MyProgramme'
import { useLang } from '../i18n/langContext'
import { useBdu } from '../lib/useBdu'
import type { BduGroup } from '../data/bdu'
import type { Key } from '../i18n/translations'

const GROUPS: { id: BduGroup; title: Key }[] = [
  { id: 'arts', title: 'groupArts' },
  { id: 'science', title: 'groupScience' },
  { id: 'commerce', title: 'groupCommerce' },
]

const rowClass = 'btn flex items-center justify-between gap-3 rounded-xl border border-line bg-glass px-4 py-3 text-ink backdrop-blur-md'

/* Bharathidasan University: every UG programme (with a search box), the common courses, the allied subjects and the exam rules. */
export default function BduProgrammes() {
  const { t } = useLang()
  const data = useBdu()
  const [q, setQ] = useState('')

  if (!data) return <p className="pt-6 text-center text-mute">{t('loading')}</p>

  const words = q.toLowerCase().split(/\s+/).filter(Boolean)
  const match = (name: string) => words.every((w) => name.toLowerCase().includes(w))
  const shown = data.programmes.filter((p) => match(p.name))
  const common = data.common.filter((p) => match(p.name))
  const allied = data.allied.filter((a) => match(a.name))
  const nothing = shown.length === 0 && common.length === 0 && allied.length === 0

  return (
    <div className="mx-auto max-w-2xl space-y-5 pt-4">
      <Link to="/dashboard" className="backlink text-sm text-mute hover:text-ink">← {t('backToDashboard')}</Link>
      <Reveal type="fade-down">
        <h1 className="text-3xl font-bold">{t('cardBdu')}</h1>
        <p className="mt-1 text-mute">{t('bduHeading')}</p>
        <p className="mt-1 text-sm text-mute">{t('bduHint')}</p>
      </Reveal>

      <Link to="/bdu/rules" className="btn block rounded-2xl border border-ink bg-glass p-4 text-ink backdrop-blur-md">
        <p className="font-bold">{t('bduRulesTitle')}</p>
        <p className="text-sm text-mute">{t('bduRulesSub')}</p>
      </Link>

      <MyProgrammeCard storeKey="bduProgramme" list={data.programmes} linkTo={(id) => `/bdu/${id}`} guessFrom="course" />

      <input
        type="search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
        placeholder={t('searchProgramme')}
        aria-label={t('searchProgramme')}
        className="w-full rounded-xl border border-line bg-glass2 px-4 py-3 text-ink outline-none focus:border-ink"
      />

      {nothing && <p className="text-sm text-mute">{t('noProgramme')}</p>}

      {GROUPS.map((g) => {
        const list = shown.filter((p) => p.group === g.id)
        if (list.length === 0) return null
        return (
          <section key={g.id} className="space-y-2">
            <h2 className="text-sm font-semibold uppercase tracking-wide text-mute">{t(g.title)}</h2>
            <div className="grid gap-2">
              {list.map((p) => (
                <Link key={p.id} to={`/bdu/${p.id}`} className={rowClass}>
                  <span className="font-semibold">{p.name}</span>
                  {p.partial && <span className="shrink-0 text-xs text-mute">{t('bduPartialShort')}</span>}
                </Link>
              ))}
            </div>
          </section>
        )
      })}

      {common.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-mute">{t('groupCommon')}</h2>
          <p className="text-xs text-mute">{t('groupCommonSub')}</p>
          <div className="grid gap-2">
            {common.map((p) => (
              <Link key={p.id} to={`/bdu/${p.id}`} className={rowClass}>
                <span className="font-semibold">{p.name}</span>
              </Link>
            ))}
          </div>
        </section>
      )}

      {allied.length > 0 && (
        <section className="space-y-2">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-mute">{t('groupAllied')}</h2>
          <p className="text-xs text-mute">{t('groupAlliedSub')}</p>
          <div className="grid gap-2">
            {allied.map((a) => (
              <Link key={a.id} to={`/bdu/allied/${a.id}`} className={rowClass}>
                <span className="font-semibold">{a.name}</span>
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}