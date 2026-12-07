import type { BduProgramme, BduSemester } from './bdu'

/* Common courses that every Bharathidasan UG student takes (language papers, value education and so on),
   plus the allied subjects. Read from the common, language and allied PDFs. */
const aec = (sem: number, tag: string, part: string, title: string, cr = 3): BduSemester => ({
  sem,
  cr: null,
  hrs: null,
  mk: null,
  ok: true,
  courses: [{ c: `Ability Enhancement Course – ${part} (${tag})`, t: title, g: tag, h: 6, cr, x: 3, i: 30, e: 70, m: 100 }],
})

const lang = (id: string, name: string, titles: string[]): BduProgramme => ({
  id,
  name,
  group: 'common',
  partial: false,
  skill: [],
  idc: [],
  semesters: titles.map((t, k) => aec(k + 1, `AEC-${['I', 'III', 'V', 'VII'][k]}`, ['I', 'III', 'V', 'VII'][k], t)),
})

const one = (sem: number, c: string, t: string, cr: number, h = 2): BduSemester => ({
  sem,
  cr: null,
  hrs: null,
  mk: null,
  ok: true,
  courses: [{ c, t, h, cr, x: 3, i: 30, e: 70, m: 100 }],
})

export const BDU_COMMON: BduProgramme[] = [
  lang('lang-tamil', 'Part I Tamil (all UG except Tamil programmes)', [
    'இக்கால இலக்கியமும், சிறுகதையும்',
    'இடைக்கால இலக்கியமும், புதினமும்',
    'காப்பியமும் நாடகமும்',
    'பண்டைய இலக்கியம்',
  ]),
  lang('lang-hindi', 'Part I Hindi', [
    'Prose, Short story, History of Hindi literature and Grammar',
    'Novel, One act play, Bakthi kaal, Comprehension and Grammar',
    'Medieval poetry, Modern poetry and Reethi kaal',
    'Aadhunik kaal, Functional Hindi anuvadh and General essay',
  ]),
  lang('lang-urdu', 'Part I Urdu', [
    'Nasr, Qawaid aur Mukalama Nigari',
    'Manzoomath, Ghazaliath aur Khutoot Nigari',
    'Afsana aur Tarjama',
    'Drama, Rubayiath aur Mazmoon Nawesi',
  ]),
  lang('lang-arabic', 'Part I Arabic', ['Basic Grammar', 'Arabic Prose', 'Poetry and Literary History', 'Arabic for Competitive Examinations']),
  lang('lang-french', 'Part I French (all UG except B.Sc. Hotel Management)', [
    'Communication in French – I',
    'Communication in French – II',
    'Communication in French – III',
    'Communication in French – IV',
  ]),
  lang('lang-french-hotel', 'Part I French (B.Sc. Hotel Management)', [
    'Communication in French – I',
    'Communication in French – II',
    'Communication in French – III',
    'Communication in French – IV',
  ]),
  lang('lang-sanskrit', 'Part I Sanskrit', [
    'Gadyam, Gadya-itihāsaḥ, Padaracanā',
    'Padyam, Padya-itihāsaḥ, Alaṅkāraḥ',
    'Nītiḥ, Vaijñānika-sāhityam, Pratyayāḥ',
    'Nāṭakam, Nāṭaka-itihāsaḥ, Sandhiḥ',
  ]),
  {
    id: 'lang-english',
    name: 'Part II English (all UG)',
    group: 'common',
    partial: false,
    skill: [],
    idc: [],
    semesters: [
      aec(1, 'AEC-II', 'II', 'Prose for Language and Communication'),
      aec(2, 'AEC-IV', 'IV', 'Poetry for Language and Communication'),
      aec(3, 'AEC-VI', 'VI', 'One-Act Plays for Language and Communication'),
      aec(4, 'AEC-VIII', 'VIII', 'Short Stories for Language and Communication'),
    ],
  },
  {
    id: 'common-core',
    name: 'Common courses (Part IV, all UG)',
    group: 'common',
    partial: false,
    skill: [],
    idc: [],
    semesters: [
      one(1, 'Part IV', 'Value Education', 2),
      one(5, 'Part IV', 'Introduction to Disaster Management', 2),
      {
        sem: 6,
        cr: null,
        hrs: null,
        mk: null,
        ok: true,
        courses: [
          { c: 'Part IV', t: 'Environmental Studies', h: 2, cr: 2, x: 3, i: 30, e: 70, m: 100 },
          { c: 'Part IV', t: 'Gender Studies', h: 2, cr: 1, x: 3, i: 30, e: 70, m: 100 },
        ],
      },
    ],
  },
  {
    id: 'idc-tamil',
    name: 'Interdisciplinary: Basic Tamil and Special Tamil',
    group: 'common',
    partial: false,
    skill: [],
    idc: [],
    semesters: [
      {
        sem: 1,
        cr: null,
        hrs: null,
        mk: null,
        ok: true,
        courses: [
          { c: 'Interdisciplinary Course 1 (no Tamil in school)', t: 'Basic Tamil – I', h: 2, cr: 2, x: 3, i: 30, e: 70, m: 100 },
          { c: 'Interdisciplinary Course 1 (Tamil up to 10+2)', t: 'Special Tamil – I', h: 2, cr: 2, x: 3, i: 30, e: 70, m: 100 },
        ],
      },
      {
        sem: 2,
        cr: null,
        hrs: null,
        mk: null,
        ok: true,
        courses: [
          { c: 'Interdisciplinary Course 2 (no Tamil in school)', t: 'Basic Tamil – II', h: 2, cr: 2, x: 3, i: 30, e: 70, m: 100 },
          { c: 'Interdisciplinary Course 2 (Tamil up to 10+2)', t: 'Special Tamil – II', h: 2, cr: 2, x: 3, i: 30, e: 70, m: 100 },
        ],
      },
    ],
  },
]

/* Allied subjects. Each folder is one allied subject; `serves` says which programmes take it. */
export type BduAllied = { id: string; name: string; serves: string }
export const BDU_ALLIED: BduAllied[] = [
  { id: 'allied-physics', name: 'Allied Physics', serves: 'B.Sc. Information Technology, Chemistry, AI and Machine Learning, Cyber Security, Mathematics, Geology' },
  { id: 'allied-chemistry', name: 'Allied Chemistry', serves: 'B.Sc. Biochemistry, Botany, Mathematics, Physics, Geology, Environmental Science, Zoology' },
  { id: 'allied-mathematics', name: 'Allied Mathematics', serves: 'B.Sc. Physics, Chemistry, Electronics, Geology; B.C.A.; B.Sc. AI and Machine Learning' },
  { id: 'allied-computer-science', name: 'Allied Computer Science', serves: 'B.Sc. Mathematics, Electronics, Geography, Chemistry' },
  { id: 'allied-electronics', name: 'Allied Electronics', serves: 'B.Sc. Computer Science, AI and Machine Learning, Information Technology, Physics' },
  { id: 'allied-statistics', name: 'Allied Statistics', serves: 'B.Sc. Geography, Data Science' },
  { id: 'allied-botany', name: 'Allied Botany', serves: 'B.Sc. Zoology, Chemistry' },
  { id: 'allied-zoology', name: 'Allied Zoology', serves: 'B.Sc. Botany, Chemistry' },
  { id: 'allied-microbiology', name: 'Allied Microbiology', serves: 'B.Sc. Biochemistry' },
  { id: 'allied-financial-accounting', name: 'Allied Financial Accounting', serves: 'B.Sc. Mathematics and other programmes that list it as an allied option' },
  { id: 'allied-management-accounting', name: 'Allied Management Accounting', serves: 'B.Sc. Mathematics and other programmes that list it as an allied option' },
  { id: 'allied-accounting-and-organizational-behavior', name: 'Allied Accounting and Organizational Behaviour', serves: 'B.C.A.' },
]