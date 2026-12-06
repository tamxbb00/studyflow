/* Tamil Nadu State Board subjects for 10th, 11th and 12th. Names in English and Tamil. */
export type Subject = { id: string; en: string; ta: string }
export type Group = { id: string; en: string; ta: string; subjects: Subject[] }

const s = (id: string, en: string, ta: string): Subject => ({ id, en, ta })

const tamil = s('tamil', 'Tamil', 'தமிழ்')
const english = s('english', 'English', 'ஆங்கிலம்')
const maths = s('maths', 'Mathematics', 'கணிதம்')
const science = s('science', 'Science', 'அறிவியல்')
const social = s('social', 'Social Science', 'சமூக அறிவியல்')
const physics = s('physics', 'Physics', 'இயற்பியல்')
const chemistry = s('chemistry', 'Chemistry', 'வேதியியல்')
const biology = s('biology', 'Biology', 'உயிரியல்')
const cs = s('cs', 'Computer Science', 'கணினி அறிவியல்')
const accountancy = s('accountancy', 'Accountancy', 'கணக்குப் பதிவியல்')
const commerce = s('commerce', 'Commerce', 'வணிகவியல்')
const economics = s('economics', 'Economics', 'பொருளியல்')
const bmaths = s('bmaths', 'Business Mathematics', 'வணிகக் கணிதம்')
const history = s('history', 'History', 'வரலாறு')
const geography = s('geography', 'Geography', 'புவியியல்')

export const SUBJECTS_10: Subject[] = [tamil, english, maths, science, social]

/* 11th and 12th: Tamil and English for everyone, plus the four subjects of the group. */
export const GROUPS: Group[] = [
  { id: 'maths-bio', en: 'Maths + Biology', ta: 'கணிதம் + உயிரியல்', subjects: [tamil, english, physics, chemistry, maths, biology] },
  { id: 'maths-cs', en: 'Maths + Computer Science', ta: 'கணிதம் + கணினி அறிவியல்', subjects: [tamil, english, physics, chemistry, maths, cs] },
  { id: 'pure-science', en: 'Pure Science', ta: 'தூய அறிவியல்', subjects: [tamil, english, physics, chemistry, maths, biology, cs] },
  { id: 'commerce', en: 'Commerce', ta: 'வணிகவியல்', subjects: [tamil, english, accountancy, commerce, economics, bmaths] },
  { id: 'arts', en: 'Arts / Humanities', ta: 'கலை / மனிதவியல்', subjects: [tamil, english, history, geography, economics, commerce] },
]

const ALL: Subject[] = [...SUBJECTS_10, ...GROUPS.flatMap((g) => g.subjects)]

export function findSubject(id: string): Subject | undefined {
  return ALL.find((x) => x.id === id)
}

export const SCHOOL_IDS = ['10', '11', '12']
export const TEXTBOOKS_URL = 'https://tntextbooks.in'