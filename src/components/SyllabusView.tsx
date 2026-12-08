import type { AnnaSyllabus } from '../data/annaSyllabus'
import { useLang } from '../i18n/langContext'

/* "Topic name: the topics" - the part before the first colon is shown in bold. */
function Topic({ text }: { text: string }) {
  const i = text.indexOf(':')
  if (i > 3 && i < 90) {
    return (
      <p>
        <span className="font-semibold">{text.slice(0, i + 1)}</span>
        {text.slice(i + 1)}
      </p>
    )
  }
  return <p>{text}</p>
}

const head = 'text-sm font-semibold uppercase tracking-wide text-mute'

/* The official syllabus of one Anna University course. */
export default function SyllabusView({ s }: { s: AnnaSyllabus }) {
  const { t } = useLang()
  return (
    <div className="space-y-4 text-sm">
      {s.obj && s.obj.length > 0 && (
        <div className="space-y-1">
          <p className={head}>{t('sylObjectives')}</p>
          <ul className="list-disc space-y-1 pl-5">
            {s.obj.map((o, i) => <li key={i}>{o}</li>)}
          </ul>
        </div>
      )}
      {s.body && s.body.length > 0 && (
        <div className="space-y-2">
          <p className={head}>{t('sylTopics')}</p>
          {s.body.map((b, i) => <Topic key={i} text={b} />)}
        </div>
      )}
      {s.assess && (
        <div className="space-y-1">
          <p className={head}>{t('sylAssess')}</p>
          <p>{s.assess}</p>
        </div>
      )}
      {s.ref && s.ref.length > 0 && (
        <div className="space-y-1">
          <p className={head}>{t('sylRefs')}</p>
          <ol className="list-decimal space-y-1 pl-5">
            {s.ref.map((r, i) => <li key={i}>{r}</li>)}
          </ol>
        </div>
      )}
      {s.web && s.web.length > 0 && (
        <div className="space-y-1">
          <p className={head}>{t('sylWeb')}</p>
          <ul className="space-y-1">
            {s.web.map((w) => (
              <li key={w} className="break-all">
                <a href={w} target="_blank" rel="noreferrer" className="underline">{w}</a>
              </li>
            ))}
          </ul>
        </div>
      )}
      <p className="text-xs text-mute">{t('sylSource')}</p>
    </div>
  )
}