const PORTFOLIO = 'https://tamxwize-portfolio.vercel.app/'

// Add your profile links here. A pill only shows when its href is filled in.
const SOCIALS = [
  { label: 'GitHub', href: '' },
  { label: 'LinkedIn', href: '' },
  { label: 'Instagram', href: '' },
]

const LINKS = ['About', 'Skills', 'Projects', 'Services', 'Contact']

const label = 'text-[0.68rem] font-semibold uppercase tracking-[0.16em]'

export default function Footer() {
  const socials = SOCIALS.filter((s) => s.href)

  return (
    <footer className="relative z-10 border-t border-line bg-glass px-5 py-6 backdrop-blur-xl">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-5 text-center md:flex-row md:items-center md:justify-between md:text-left">
        <div>
          <a href={PORTFOLIO} target="_blank" rel="noopener noreferrer" className="text-xl font-extrabold tracking-tight text-ink">
            <span className="text-[#e11d2e]">T</span>AMXWIZE.
          </a>
          <p className="mt-1 font-mono text-[0.65rem] uppercase tracking-[0.14em] text-mute">
            Founder &amp; CEO · Cyber Security · Quantum Computing
          </p>
        </div>

        {socials.length > 0 && (
          <div className="flex flex-wrap justify-center gap-2">
            {socials.map((s) => (
              <a
                key={s.label}
                href={s.href}
                target="_blank"
                rel="noopener noreferrer"
                className={`${label} rounded-full border border-line bg-glass2 px-4 py-2 text-ink transition-colors hover:border-ink`}
              >
                {s.label}
              </a>
            ))}
          </div>
        )}

        <div className="flex flex-col items-center gap-2 md:items-end">
          <nav aria-label="TAMX Wize links" className="flex flex-wrap justify-center gap-x-4 gap-y-1">
            {LINKS.map((l) => (
              <a
                key={l}
                href={`${PORTFOLIO}#${l.toLowerCase()}`}
                target="_blank"
                rel="noopener noreferrer"
                className={`${label} text-mute transition-colors hover:text-ink`}
              >
                {l}
              </a>
            ))}
          </nav>
          <p className="font-mono text-[0.65rem] uppercase tracking-[0.12em] text-mute">
            Made by{' '}
            <a href={PORTFOLIO} target="_blank" rel="noopener noreferrer" className="underline underline-offset-2 hover:text-ink">
              TAMX Wize Technologies
            </a>
            {' '}· © {new Date().getFullYear()} All rights reserved.
          </p>
        </div>
      </div>
    </footer>
  )
}