import { useEffect, type ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { ParticleField } from './ParticleField'
import { SparkCursor } from './SparkCursor'
import Reveal from '../Reveal'
import '../../aubergine.css'

export default function AuthShell({ title, heading, intro, children }: {
  title: string; heading: string; intro: string; children: ReactNode
}) {
  useEffect(() => {
    const root = document.documentElement
    const meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]')
    const prevColor = meta?.content
    const prevTitle = document.title
    root.classList.add('aub-theme')
    if (meta) meta.content = '#160F17'
    document.title = title
    return () => {
      root.classList.remove('aub-theme')
      if (meta && prevColor) meta.content = prevColor
      document.title = prevTitle
    }
  }, [title])

  return (
    <div className="aub relative isolate flex min-h-screen flex-col">
      <ParticleField palette="rose" />
      <div className="aub-ambient" aria-hidden="true"><i className="o1" /><i className="o3" /></div>
      <SparkCursor palette="rose" />
      <main className="relative z-10 flex flex-1 items-center justify-center px-4 py-10">
        <section className="aub-glass aub-rise w-full max-w-md p-6 sm:p-9" aria-labelledby="auth-title">
          <Reveal type="fade-right" delay={150}>
            <p className="aub-accent text-xs font-semibold uppercase tracking-[0.2em]">StudyFlow</p>
            <h1 id="auth-title" className="mt-2 text-3xl sm:text-4xl">{heading}</h1>
          </Reveal>
          <Reveal type="fade-left" delay={300}>
            <p className="aub-muted mt-2 text-sm">{intro}</p>
          </Reveal>
          <Reveal type="fade-up" delay={450}>
            {children}
          </Reveal>
        </section>
      </main>
      <footer className="relative z-10 pb-6 text-center text-xs aub-muted">
        &copy; {new Date().getFullYear()} StudyFlow by TAMX Wize &middot;{' '}
        <Link to="/privacy" className="aub-link">Privacy</Link>
      </footer>
    </div>
  )
}