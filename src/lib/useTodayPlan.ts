import { useMemo } from 'react'
import { GROUPS, SUBJECTS_10 } from '../data/tn'
import { useLang } from '../i18n/langContext'
import { buildPlan, type Plan, type PlanSubject } from './plan'
import { useFolders } from './useFolders'
import { nextExam } from './exams'

/* Builds today's plan from the sign-up answers and the student's subjects. */
export function useTodayPlan(answers: Record<string, unknown>, dueCards: number, now: Date): Plan {
  const { lang } = useLang()
  const { folders } = useFolders()
  const a = answers as Record<string, string | undefined>

  const subjects = useMemo<PlanSubject[]>(() => {
    const school = a.level === '10' ? SUBJECTS_10 : a.level === '11' || a.level === '12' ? (GROUPS.find((g) => g.id === a.group) ?? GROUPS[2]).subjects : null
    if (school) return school.map((s) => ({ name: lang === 'ta' ? s.ta : s.en, match: [s.en, s.ta] }))
    return (folders ?? []).map((f) => ({ name: f.name, match: [f.name] }))
  }, [a.level, a.group, folders, lang])

  const exam = nextExam(answers, now)

  return buildPlan({
    now,
    wake: a.wake ?? '',
    sleep: a.sleep ?? '',
    start: a.startTime ?? '',
    end: a.endTime ?? '',
    hours: a.hours ?? '2',
    bestTime: a.bestTime ?? '',
    hard: a.hardSubjects ?? '',
    subjects,
    dueCards,
    travel: a.travelMinutes,
    tuitionDays: a.tuitionDays,
    tuitionStart: a.tuitionStart,
    tuitionEnd: a.tuitionEnd,
    saturday: a.saturday,
    examName: exam.name,
    examDate: exam.date,
  })
}