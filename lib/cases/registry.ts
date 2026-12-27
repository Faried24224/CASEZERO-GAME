import { CASE_DATE, CASE_FILE, type Difficulty } from '@/lib/case-data'

export type CaseId = 'cz-0001' | 'cz-0002' | 'cz-0003' | 'cz-0004' | 'cz-0005' | 'cz-0006'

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
