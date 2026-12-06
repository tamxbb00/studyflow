import type { Key } from '../i18n/translations'

/* The six dashboard buttons. `levelValue` matches the answer saved in the sign-up questions. */
export type SectionInfo = {
  id: string
  title: Key
  subtitle: Key
  to: string
  levelValue?: string
}

export const SECTIONS: SectionInfo[] = [
  { id: '10', title: 'card10', subtitle: 'card10Sub', to: '/section/10', levelValue: '10' },
  { id: '11', title: 'card11', subtitle: 'card11Sub', to: '/section/11', levelValue: '11' },
  { id: '12', title: 'card12', subtitle: 'card12Sub', to: '/section/12', levelValue: '12' },
  { id: 'anna', title: 'cardAnna', subtitle: 'cardAnnaSub', to: '/section/anna', levelValue: 'anna' },
  { id: 'bdu', title: 'cardBdu', subtitle: 'cardBduSub', to: '/section/bdu', levelValue: 'bdu' },
  { id: 'subjects', title: 'cardSubjects', subtitle: 'cardSubjectsSub', to: '/subjects' },
]