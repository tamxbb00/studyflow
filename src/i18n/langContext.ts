import { createContext, useContext } from 'react'
import type { Key, Lang } from './translations'

export type LangValue = {
  lang: Lang
  toggle: () => void
  /* t('welcomeBack', { name: 'Tamil' }) gives the sentence in the current language */
  t: (key: Key, vars?: Record<string, string>) => string
}

export const LangContext = createContext<LangValue | null>(null)

export function useLang(): LangValue {
  const value = useContext(LangContext)
  if (!value) throw new Error('useLang must be used inside <LanguageProvider>')
  return value
}