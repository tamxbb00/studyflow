import { useLang } from '../i18n/langContext'
import type { AiTask } from '../lib/askAi'
import { parseCards, parseQuiz } from '../lib/study'
import CardsList from './CardsList'
import ReadAloudButton from './ReadAloudButton'
import QuizRunner from './QuizRunner'

/* Shows an AI answer the right way: plain text, an interactive quiz, or a flashcard list. */
export default function AiOutput({ task, answer, source }: { task: AiTask; answer: string; source: string }) {
  const { t } = useLang()
  if (task === 'quiz') {
    const quiz = parseQuiz(answer)
    return quiz ? <QuizRunner quiz={quiz} source={source} /> : <p className="text-sm text-red-400">{t('aiUnavailable')}</p>
  }
  if (task === 'flashcards') {
    const cards = parseCards(answer)
    return cards ? <CardsList cards={cards} source={source} /> : <p className="text-sm text-red-400">{t('aiUnavailable')}</p>
  }
  return (
    <div className="space-y-2">
      <div className="whitespace-pre-wrap rounded-xl border border-line bg-glass2 p-3 text-sm leading-relaxed">{answer}</div>
      <ReadAloudButton text={answer} />
    </div>
  )
}