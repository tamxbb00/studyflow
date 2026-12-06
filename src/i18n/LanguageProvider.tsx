import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react'
import { LangContext, type LangValue } from './langContext'
import { dictionaries, type Lang } from './translations'

const KEY = 'studyflow-lang'

/* English is the default. The choice is remembered on this device. */
function read(): Lang {
  try {
    return localStorage.getItem(KEY) === 'ta' ? 'ta' : 'en'
  } catch {
    return 'en'
  }
}

export default function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLang] = useState<Lang>(read)

  /* lets the browser pick the right Tamil font and screen readers the right voice */
  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])

  const toggle = useCallback(() => {
    setLang((current) => {
      const next: Lang = current === 'en' ? 'ta' : 'en'
      try {
        localStorage.setItem(KEY, next)
      } catch {
        /* private mode: the choice just won't be remembered */
      }
      return next
    })
  }, [])

  const t = useCallback<LangValue['t']>(
    (key, vars) => {
      let text: string = dictionaries[lang][key]
      if (vars) for (const [name, value] of Object.entries(vars)) text = text.replaceAll(`{${name}}`, value)
      return text
    },
    [lang],
  )

  const value = useMemo<LangValue>(() => ({ lang, toggle, t }), [lang, toggle, t])
  return <LangContext.Provider value={value}>{children}</LangContext.Provider>
}