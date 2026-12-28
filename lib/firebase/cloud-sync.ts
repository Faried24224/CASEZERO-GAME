import type { AlibiStatus, Difficulty, InvestigationStatus } from '@/lib/case-data'
import type { CaseKey } from '@/lib/cases/types'

export const MAX_DETECTIVE_NAME_LEN = 32
export const VALID_CASE_KEYS = new Set<string>([
  'cz-0001',
  'cz-0002',
  'cz-0003',
  'cz-0004',
  'cz-0005',
  'cz-0006',
  'cz-0007',
  'cz-0008',
  'cz-0009',
  'cz-0010',
  'cz-0011',
  'cz-0012',
  'cz-0013',
  'cz-0014',
  'cz-0015',
  'cz-0016',
  'cz-0017',
  'cz-0018',
  'cz-0019',
  'cz-0020',
])
const VALID_DIFFICULTIES = new Set<string>(['rookie', 'detective', 'hardboiled'])

export type CloudUserProfilePayload = {
  ownerId: string
  detectiveName: string
  detectiveAge: number
  difficulty: Difficulty
  activeCaseKey: CaseKey
  totalSolved: number
  bestScore: number
}

export type CloudCaseSavePayload = {
  ownerId: string
  caseKey: CaseKey
  accepted: boolean
  explored: string[]
  inspectedClues: string[]
  corroboratedClues: string[]
  interviewedCharacters: string[]
  discoveredCharacters: string[]
  presentedPairs: string[]
  linkedPairs: string[]
  alibiStatusMap: Record<string, AlibiStatus>
  characterStatusMap: Record<string, InvestigationStatus>
  warrantAttempts: number
  solved: boolean
  score: number
  endingTier: string
}

function clampStringList(input: unknown, maxItems: number, maxLen = 128): string[] {
  if (!Array.isArray(input)) return []
  const clean: string[] = []
  const seen = new Set<string>()
  for (const item of input) {
    if (typeof item !== 'string') continue
    const trimmed = item.trim().slice(0, maxLen)
    if (!trimmed || seen.has(trimmed)) continue
    seen.add(trimmed)
    clean.push(trimmed)
    if (clean.length >= maxItems) break
  }
  return clean
}

function clampStatusMap<T extends string>(
  input: unknown,
  maxEntries = 20,
): Record<string, T> {
  if (!input || typeof input !== 'object') return {}
  const out: Record<string, T> = {}
  let count = 0
  for (const [k, v] of Object.entries(input as Record<string, unknown>)) {
    if (count >= maxEntries) break
    if (typeof k !== 'string' || typeof v !== 'string') continue
    const cleanKey = k.trim().slice(0, 64)
    const cleanVal = v.trim().slice(0, 48)
    if (!cleanKey || !cleanVal) continue
    out[cleanKey] = cleanVal as T
    count++
  }
  return out
}

export function sanitizeUserProfilePayload(input: {
  ownerId: string
  detectiveName: string
  detectiveAge: number
  difficulty: string
  activeCaseKey: string
  totalSolved: number
  bestScore: number
}): CloudUserProfilePayload {
  const ownerId = input.ownerId.trim().slice(0, 128)
  if (!ownerId || !/^[a-zA-Z0-9_\-]+$/.test(ownerId)) {
    throw new Error('Invalid ownerId')
  }
  const cleanName = input.detectiveName.trim().slice(0, MAX_DETECTIVE_NAME_LEN)
  const detectiveName = cleanName.length >= 2 ? cleanName : 'Detective'
  const rawAge = Number.isFinite(input.detectiveAge) ? Math.round(input.detectiveAge) : 32
  const detectiveAge = Math.max(13, Math.min(120, rawAge))
  const difficulty: Difficulty = VALID_DIFFICULTIES.has(input.difficulty)
    ? (input.difficulty as Difficulty)
    : 'detective'
  const activeCaseKey: CaseKey = VALID_CASE_KEYS.has(input.activeCaseKey)
    ? (input.activeCaseKey as CaseKey)
    : 'cz-0001'
  const totalSolved = Math.max(0, Math.min(20, Math.round(input.totalSolved || 0)))
  const bestScore = Math.max(0, Math.min(100, Math.round(input.bestScore || 0)))

  return {
    ownerId,
    detectiveName,
    detectiveAge,
    difficulty,
    activeCaseKey,
    totalSolved,
    bestScore,
  }
}

export function sanitizeCaseSavePayload(input: {
  ownerId: string
  caseKey: string
  accepted: boolean
  explored: unknown
  inspectedClues: unknown
  corroboratedClues: unknown
  interviewedCharacters: unknown
  discoveredCharacters: unknown
  presentedPairs: unknown
  linkedPairs: unknown
  alibiStatusMap: unknown
  characterStatusMap: unknown
  warrantAttempts: number
  solved: boolean
  score: number
  endingTier: string
}): CloudCaseSavePayload {
  const ownerId = input.ownerId.trim().slice(0, 128)
  if (!ownerId || !/^[a-zA-Z0-9_\-]+$/.test(ownerId)) {
    throw new Error('Invalid ownerId')
  }
  if (!VALID_CASE_KEYS.has(input.caseKey)) {
    throw new Error(`Invalid caseKey: ${input.caseKey}`)
  }
  const warrantAttempts = Math.max(0, Math.min(50, Math.floor(input.warrantAttempts || 0)))
  const score = Math.max(0, Math.min(100, Math.round(input.score || 0)))
  const endingTier = typeof input.endingTier === 'string' ? input.endingTier.trim().slice(0, 48) : ''

  return {
    ownerId,
    caseKey: input.caseKey as CaseKey,
    accepted: Boolean(input.accepted),
    explored: clampStringList(input.explored, 15, 64),
    inspectedClues: clampStringList(input.inspectedClues, 40, 64),
    corroboratedClues: clampStringList(input.corroboratedClues, 40, 64),
    interviewedCharacters: clampStringList(input.interviewedCharacters, 20, 64),
    discoveredCharacters: clampStringList(input.discoveredCharacters, 20, 64),
    presentedPairs: clampStringList(input.presentedPairs, 120, 128),
    linkedPairs: clampStringList(input.linkedPairs, 80, 128),
    alibiStatusMap: clampStatusMap<AlibiStatus>(input.alibiStatusMap, 20),
    characterStatusMap: clampStatusMap<InvestigationStatus>(input.characterStatusMap, 20),
    warrantAttempts,
    solved: Boolean(input.solved),
    score,
    endingTier,
  }
}
