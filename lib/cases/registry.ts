import { CASE_DATE, CASE_FILE, type Difficulty } from '@/lib/case-data'

export type CaseId =
  | 'cz-0001'
  | 'cz-0002'
  | 'cz-0003'
  | 'cz-0004'
  | 'cz-0005'
  | 'cz-0006'
  | 'cz-0007'
  | 'cz-0008'
  | 'cz-0009'
  | 'cz-0010'
  | 'cz-0011'
  | 'cz-0012'
  | 'cz-0013'
  | 'cz-0014'
  | 'cz-0015'
  | 'cz-0016'
  | 'cz-0017'
  | 'cz-0018'
  | 'cz-0019'
  | 'cz-0020'

export type CaseRegistryEntry = {
  id: CaseId
  number: string
  title: string
  date: string
  tagline: string
  status: 'active' | 'coming_soon'
  thumbnail?: string
  requiresSolved?: CaseId
}

export const CASE_REGISTRY: CaseRegistryEntry[] = [
  {
    id: 'cz-0001',
    number: CASE_FILE.number,
    title: CASE_FILE.title,
    date: CASE_DATE,
    tagline: 'Locked penthouse neural overload inside Aether Tower.',
    status: 'active',
    thumbnail: '/case/crime-scene.png',
  },
  {
    id: 'cz-0002',
    number: 'CZ-0002',
    title: 'The Last Transmission',
    date: '2087-11-18',
    tagline: "Some messages aren't meant to be heard.",
    status: 'active',
    thumbnail: '/case/case2-cover.jpg',
  },
  {
    id: 'cz-0003',
    number: 'CZ-0003',
    title: 'The Ghost Passenger',
    date: '2087-12-04',
    tagline: 'Someone boarded. No one remembers who.',
    status: 'active',
    thumbnail: '/case/case3-cover.jpg',
  },
  {
    id: 'cz-0004',
    number: 'CZ-0004',
    title: "The Daughter's Confession",
    date: '2087-12-18',
    tagline: 'She confessed to killing her father. The evidence tells a different story.',
    status: 'active',
    thumbnail: '/case/case4-cover.jpg',
  },
  {
    id: 'cz-0005',
    number: 'CZ-0005',
    title: 'The Hollow Circle',
    date: '2087-12-26',
    tagline: "You solved the murder. You haven't discovered who ordered it.",
    status: 'active',
    thumbnail: '/case/case5-cover.jpg',
    requiresSolved: 'cz-0004',
  },
  {
    id: 'cz-0006',
    number: 'CZ-0006',
    title: 'Room 909',
    date: '2087-12-28',
    tagline: 'The room was locked. He threatened him. He went back. That still doesn’t make him a killer.',
    status: 'active',
    thumbnail: '/case/case6-cover.jpg',
  },
  {
    id: 'cz-0007',
    number: 'CZ-0007',
    title: 'The Frozen Vault',
    date: '2088-01-05',
    tagline: 'No outer seal broke during the ice storm. Yet the vault changed hands from inside.',
    status: 'active',
    thumbnail: '/case/case7-cover.jpg',
  },
  {
    id: 'cz-0008',
    number: 'CZ-0008',
    title: 'The Glass Reef',
    date: '2088-01-19',
    tagline: 'Four scientists drank from the same sealed water crate. Only one died at dinner.',
    status: 'active',
    thumbnail: '/case/case8-cover.jpg',
  },
  {
    id: 'cz-0009',
    number: 'CZ-0009',
    title: 'The Encore Fire',
    date: '2088-02-02',
    tagline: 'The flash fire looked like a rehearsal accident. Until dental charts named the body inside.',
    status: 'active',
    thumbnail: '/case/case9-cover.jpg',
  },
  {
    id: 'cz-0010',
    number: 'CZ-0010',
    title: 'The Clockwork Witness',
    date: '2088-02-14',
    tagline: 'No body was left behind. Only an off-tempo city chime—and a trapped watchmaker tapping for air.',
    status: 'active',
    thumbnail: '/case/case10-cover.jpg',
  },
  {
    id: 'cz-0011',
    number: 'CZ-0011',
    title: 'The Whiteout Convoy',
    date: '2088-02-28',
    tagline: 'Sixty million cleared from a moving armored train—while every exterior door stayed welded shut.',
    status: 'active',
    thumbnail: '/case/case11-cover.jpg',
  },
  {
    id: 'cz-0012',
    number: 'CZ-0012',
    title: 'The Nightshade Auction',
    date: '2088-03-09',
    tagline: 'Under humid bio-dome glass, a deadly asthma attack struck right before the winning bid fell.',
    status: 'active',
    thumbnail: '/case/case12-cover.svg',
  },
  {
    id: 'cz-0013',
    number: 'CZ-0013',
    title: 'The Quiet Ward',
    date: '2088-03-17',
    tagline: 'A forty-second hospital brownout hid an impossible extraction inside an intensive care ward.',
    status: 'active',
    thumbnail: '/case/case13-cover.svg',
  },
  {
    id: 'cz-0014',
    number: 'CZ-0014',
    title: 'The Foundry Ghost',
    date: '2088-03-25',
    tagline: 'Inside an uncrewed steel mill, an overhead crane magnet moved off schedule and claimed a whistleblower.',
    status: 'active',
    thumbnail: '/case/case14-cover.jpg',
  },
  {
    id: 'cz-0015',
    number: 'CZ-0015',
    title: 'The Broken Cipher',
    date: '2088-04-03',
    tagline: 'Before ten thousand cheering spectators, a championship gamer collapsed inside a grounded glass pod.',
    status: 'active',
    thumbnail: '/case/case15-cover.jpg',
  },
  {
    id: 'cz-0016',
    number: 'CZ-0016',
    title: 'The Sunken Archive',
    date: '2088-04-12',
    tagline: 'Seventy meters below harbor tide, a steel flood bulkhead sealed on its own—or by command.',
    status: 'active',
    thumbnail: '/case/case16-cover.jpg',
  },
  {
    id: 'cz-0017',
    number: 'CZ-0017',
    title: 'The Sealed Chambers',
    date: '2088-04-20',
    tagline: 'A fatal gunshot inside a locked courthouse chamber—while every metal gate scanned zero.',
    status: 'active',
    thumbnail: '/case/case17-cover.svg',
  },
  {
    id: 'cz-0018',
    number: 'CZ-0018',
    title: 'The Orbit Drop',
    date: '2088-04-29',
    tagline: 'Nine thousand meters above the skyline, her cockpit read safe ground pressure while she suffocated.',
    status: 'active',
    thumbnail: '/case/case18-cover.jpg',
  },
  {
    id: 'cz-0019',
    number: 'CZ-0019',
    title: 'The Amber Negative',
    date: '2088-05-07',
    tagline: 'Sulfur fumes choked a darkroom behind a revolving door that never spun—while one plate burned to ash.',
    status: 'active',
    thumbnail: '/case/case19-cover.svg',
  },
  {
    id: 'cz-0020',
    number: 'CZ-0020',
    title: 'The Final Warrant',
    date: '2088-05-15',
    tagline: 'Inside Precinct 9’s own sub-basement vault, an IA thermite charge wiped the syndicate mole ledger—and framed your partner.',
    status: 'active',
    thumbnail: '/case/case20-cover.jpg',
  },
]

export type SolvedCaseRecord = {
  caseId: CaseId
  caseNumber: string
  title: string
  score: number
  rank: string
  difficulty: Difficulty
  attempts: number
  solvedAt: string
}

export type CareerRecord = {
  solvedCases: Partial<Record<CaseId, SolvedCaseRecord>>
  totalSolved: number
  bestScore: number
}

export const CAREER_STORAGE_KEY = 'casezero:career:v1'

export function emptyCareerRecord(): CareerRecord {
  return {
    solvedCases: {},
    totalSolved: 0,
    bestScore: 0,
  }
}

export function loadCareerRecord(): CareerRecord {
  if (typeof window === 'undefined') return emptyCareerRecord()
  try {
    const raw = window.localStorage.getItem(CAREER_STORAGE_KEY)
    if (!raw) return emptyCareerRecord()
    const parsed = JSON.parse(raw) as Partial<CareerRecord>
    const solvedCases =
      parsed && parsed.solvedCases && typeof parsed.solvedCases === 'object'
        ? parsed.solvedCases
        : {}
    const values = Object.values(solvedCases).filter((v): v is SolvedCaseRecord => !!v && typeof v.score === 'number')
    return {
      solvedCases,
      totalSolved: values.length,
      bestScore: values.reduce((max, v) => Math.max(max, v.score), 0),
    }
  } catch {
    return emptyCareerRecord()
  }
}

export function saveSolvedCase(record: SolvedCaseRecord): CareerRecord {
  const current = loadCareerRecord()
  const existing = current.solvedCases[record.caseId]
  const bestForCase = existing && existing.score > record.score ? existing : record
  const nextCases: Partial<Record<CaseId, SolvedCaseRecord>> = {
    ...current.solvedCases,
    [record.caseId]: bestForCase,
  }
  const values = Object.values(nextCases).filter((v): v is SolvedCaseRecord => !!v)
  const next: CareerRecord = {
    solvedCases: nextCases,
    totalSolved: values.length,
    bestScore: values.reduce((max, v) => Math.max(max, v.score), 0),
  }
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(CAREER_STORAGE_KEY, JSON.stringify(next))
    } catch {
      // ignore storage errors
    }
  }
  return next
}

export function isCaseUnlocked(caseId: CaseId, career: CareerRecord): boolean {
  const entry = CASE_REGISTRY.find((c) => c.id === caseId)
  if (!entry?.requiresSolved) return true
  return Boolean(career.solvedCases[entry.requiresSolved])
}

export function careerRankFromTotal(totalSolved: number, bestScore: number): string {
  if (totalSolved >= 20 && bestScore >= 90) return 'Architect of Precinct 9'
  if (totalSolved >= 15 && bestScore >= 90) return 'Supreme Marshal of Precinct 9'
  if (totalSolved >= 10 && bestScore >= 90) return 'Grand Commissioner of Precinct 9'
  if (totalSolved >= 8 && bestScore >= 90) return 'High Marshal of Precinct 9'
  if (totalSolved >= 6 && bestScore >= 90) return 'Legend of Precinct 9'
  if (totalSolved >= 5 && bestScore >= 90) return 'Director of Precinct 9'
  if (totalSolved >= 4 && bestScore >= 90) return 'Deputy Commissioner'
  if (totalSolved >= 3 && bestScore >= 90) return 'Commissioner of Precinct 9'
  if (totalSolved >= 2 && bestScore >= 90) return 'Chief Inspector'
  if (totalSolved >= 1 && bestScore >= 90) return 'Lead Inspector'
  if (totalSolved >= 1 && bestScore >= 70) return 'Senior Detective'
  if (totalSolved >= 1) return 'Field Detective'
  return 'Precinct Recruit'
}
