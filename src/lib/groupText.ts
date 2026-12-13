import type { XT } from '../i18n/extra'
import type { GroupProblem } from './groups'

/* The sentence a student sees for each group problem. */
export function groupProblemText(x: XT, p: GroupProblem): string {
  if (p === 'not_found') return x('gErrNotFound')
  if (p === 'full') return x('gErrFull')
  if (p === 'too_many') return x('gErrTooMany')
  if (p === 'group_full') return x('gErrGroupFull')
  if (p === 'type') return x('gErrType')
  if (p === 'size') return x('gErrSize')
  if (p === 'setup') return x('gNeedSetup')
  return x('gErrGeneric', { message: p })
}