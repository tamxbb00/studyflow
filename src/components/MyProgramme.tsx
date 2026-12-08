import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useLang } from '../i18n/langContext'
import { suggestProgramme, useMine, type MineKey } from '../lib/useMine'

type Item = { id: string; name: string }

/* "Your programme" card for the top of the Anna and Bharathidasan pages. */
export function MyProgrammeCard({ storeKey, list, linkTo, guessFrom }: {
  storeKey: MineKey
  list: Item[]
  linkTo: (id: string) => string
  guessFrom: string
}) {
  const { lang } = useLang()
  const { get, set, answers } = useMine()
  const [hidden, setHidden] = useState(false)
  const [problem, setProblem] = useState<string | null>(null)
  const tx = (en: string, ta: string) => (lang === 'ta' ? ta : en)

  const mineId = get(storeKey)
  const mine = list.find((p) => p.id === mineId)
  const typed = typeof answers[guessFrom] === 'string' ? (answers[guessFrom] as string) : ''
  const guess = mine || hidden ? null : suggestProgramme(typed, list)

  if (mine) {
    return (
      <Link to={linkTo(mine.id)} className="btn block rounded-2xl border border-ink bg-glass p-4 text-ink backdrop-blur-md">
        <p className="text-xs font-semibold text-mute">★ {tx('Your programme', 'உங்கள் படிப்பு')}</p>
        <p className="font-bold">{mine.name}</p>
      </Link>
    )
  }
  if (!guess) return null
  return (
    <div className="space-y-2 rounded-2xl border border-ink bg-glass p-4 backdrop-blur-md">
      <p className="text-sm">{tx('Is this your programme?', 'இதுதான் உங்கள் படிப்பா?')}</p>
      <p className="font-bold">{guess.name}</p>
      <div className="flex gap-2">
        <button
          type="button"
          className="btn rounded-xl border border-line bg-glass2 px-4 py-2 text-sm font-semibold text-ink"
          onClick={async () => setProblem(await set(storeKey, guess.id))}
        >
          {tx('Yes, save it', 'ஆம், சேமி')}
        </button>
        <button type="button" className="btn rounded-xl border border-line bg-glass px-4 py-2 text-sm font-semibold text-ink" onClick={() => setHidden(true)}>
          {tx('No', 'இல்லை')}
        </button>
      </div>
      {problem && <p className="text-sm text-red-400">{problem}</p>}
    </div>
  )
}

/* Button on a programme page: set it as "my programme". */
export function SetMineButton({ storeKey, id }: { storeKey: MineKey; id: string }) {
  const { lang } = useLang()
  const { get, set } = useMine()
  const [problem, setProblem] = useState<string | null>(null)
  const tx = (en: string, ta: string) => (lang === 'ta' ? ta : en)
  const isMine = get(storeKey) === id

  return (
    <div>
      <button
        type="button"
        disabled={isMine}
        onClick={async () => setProblem(await set(storeKey, id))}
        className="btn rounded-xl border border-line bg-glass2 px-4 py-2 text-sm font-semibold text-ink disabled:opacity-70"
      >
        {isMine ? `★ ${tx('My programme', 'என் படிப்பு')}` : `☆ ${tx('Set as my programme', 'என் படிப்பாக அமை')}`}
      </button>
      {problem && <p className="mt-1 text-sm text-red-400">{problem}</p>}
    </div>
  )
}