import { useX, type XKey } from '../i18n/extra'

type Kind = 'school' | 'anna' | 'bdu'
type Item = { href: string; label: XKey }

/* A hand-picked list of free practice websites. The addresses were NOT opened by a test, so the note below says so. */
const LINKS: Record<Kind, Item[]> = {
  school: [
    { href: 'https://www.tntextbooks.in/', label: 'pTextbooks' },
    { href: 'https://www.khanacademy.org/', label: 'pKhan' },
    { href: 'https://diksha.gov.in/', label: 'pDiksha' },
  ],
  anna: [
    { href: 'https://nptel.ac.in/', label: 'pNptel' },
    { href: 'https://www.geeksforgeeks.org/', label: 'pGfg' },
    { href: 'https://www.w3schools.com/', label: 'pW3' },
    { href: 'https://www.hackerrank.com/', label: 'pHacker' },
    { href: 'https://leetcode.com/', label: 'pLeet' },
  ],
  bdu: [
    { href: 'https://swayam.gov.in/', label: 'pSwayam' },
    { href: 'https://nptel.ac.in/', label: 'pNptel' },
    { href: 'https://www.khanacademy.org/', label: 'pKhan' },
  ],
}

export default function PracticeLinks({ kind }: { kind: Kind }) {
  const x = useX()
  return (
    <section className="space-y-2 rounded-2xl border border-line bg-glass p-5 backdrop-blur-md">
      <h2 className="text-lg font-bold">{x('pTitle')}</h2>
      <ul className="space-y-1.5">
        {LINKS[kind].map((l) => (
          <li key={l.href + l.label}>
            <a href={l.href} target="_blank" rel="noopener noreferrer" className="text-sm underline">{x(l.label)} ↗</a>
          </li>
        ))}
      </ul>
      <p className="text-xs text-mute">{x('pNote')}</p>
    </section>
  )
}