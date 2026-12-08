import type { ReactNode } from 'react'
import { useLang } from '../i18n/langContext'
import type { Syl } from '../lib/useSyllabus'

const box = 'space-y-2 rounded-2xl border border-line bg-glass p-4 backdrop-blur-md'

/* A topic line such as "Differential Calculus: Functions, graph ..." gets a bold heading. */
function Para({ text }: { text: string }) {
  const m = /^([A-Z][^:.]{2,70}):\s+([\s\S]+)$/.exec(text)
  if (m) return <p className="text-sm"><strong>{m[1]}:</strong> {m[2]}</p>
  return <p className="text-sm">{text}</p>
}

function Linked({ text }: { text: string }) {
  const parts = text.split(/(https?:\/\/[^\s)]+)/g)
  return (
    <p className="break-words text-sm">
      {parts.map((p, i) =>
        /^https?:\/\//.test(p) ? <a key={i} href={p} target="_blank" rel="noopener noreferrer" className="underline">{p}</a> : p,
      )}
    </p>
  )
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className={box}>
      <h2 className="font-semibold">{title}</h2>
      {children}
    </section>
  )
}

/* The syllabus of one Anna University course, read from the official curriculum PDF. */
export default function Syllabus({ rec }: { rec: Syl }) {
  const { lang } = useLang()
  const tx = (en: string, ta: string) => (lang === 'ta' ? ta : en)
  return (
    <div className="space-y-3">
      {rec.o && rec.o.length > 0 && (
        <Section title={tx('Course objectives', 'பாட நோக்கங்கள்')}>
          {rec.o.map((x, i) => <Para key={i} text={x} />)}
        </Section>
      )}
      {rec.b && rec.b.length > 0 && (
        <Section title={tx('Syllabus', 'பாடத்திட்டம்')}>
          {rec.b.map((x, i) => <Para key={i} text={x} />)}
        </Section>
      )}
      {rec.a && (
        <Section title={tx('How it is assessed', 'மதிப்பீட்டு முறை')}>
          <p className="text-sm">{rec.a}</p>
        </Section>
      )}
      {rec.r && rec.r.length > 0 && (
        <Section title={tx('Books and references', 'நூல்கள் மற்றும் குறிப்புகள்')}>
          {rec.r.map((x, i) => <Linked key={i} text={x} />)}
        </Section>
      )}
      {rec.e && rec.e.length > 0 && (
        <Section title={tx('Free online resources', 'இலவச இணைய வளங்கள்')}>
          {rec.e.map((x, i) => <Linked key={i} text={x} />)}
        </Section>
      )}
    </div>
  )
}