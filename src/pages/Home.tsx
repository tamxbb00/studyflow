import Reveal from '../components/Reveal'

export default function Home() {
  return (
    <div className="mx-auto max-w-xl space-y-4 pt-6">
      <Reveal type="fade-right">
        <h1 className="text-3xl font-bold">Welcome to StudyFlow</h1>
      </Reveal>
      <Reveal type="fade-left" delay={150}>
        <p className="text-gray-300">Your subjects, notes and study plan in one calm place.</p>
      </Reveal>
      <Reveal type="zoom-in" delay={300}>
        <button className="btn rounded-2xl border border-white/20 bg-white/10 px-5 py-3 font-semibold backdrop-blur-md">
          Get started
        </button>
      </Reveal>
    </div>
  )
}