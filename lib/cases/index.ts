import { CASE_0001_BUNDLE } from './cz-0001'
import { CASE_0002_BUNDLE } from './cz-0002/data'
import { CASE_0003_BUNDLE } from './cz-0003/data'
import { CASE_0004_BUNDLE } from './cz-0004/data'
import { CASE_0005_BUNDLE } from './cz-0005/data'
import { CASE_0006_BUNDLE } from './cz-0006/data'
import { CASE_0007_BUNDLE } from './cz-0007/data'
import { CASE_0008_BUNDLE } from './cz-0008/data'
import { CASE_0009_BUNDLE } from './cz-0009/data'
import { CASE_0010_BUNDLE } from './cz-0010/data'
import { CASE_0011_BUNDLE } from './cz-0011/data'
import { CASE_0012_BUNDLE } from './cz-0012/data'
import { CASE_0013_BUNDLE } from './cz-0013/data'
import { CASE_0014_BUNDLE } from './cz-0014/data'
import { CASE_0015_BUNDLE } from './cz-0015/data'
import { CASE_0016_BUNDLE } from './cz-0016/data'
import { CASE_0017_BUNDLE } from './cz-0017/data'
import { CASE_0018_BUNDLE } from './cz-0018/data'
import { CASE_0019_BUNDLE } from './cz-0019/data'
import { CASE_0020_BUNDLE } from './cz-0020/data'
import type { CaseKey, GenericCaseBundle, InvestigationStage } from './types'

export const CASE_BUNDLES: Record<CaseKey, GenericCaseBundle> = {
  'cz-0001': CASE_0001_BUNDLE,
  'cz-0002': CASE_0002_BUNDLE,
  'cz-0003': CASE_0003_BUNDLE,
  'cz-0004': CASE_0004_BUNDLE,
  'cz-0005': CASE_0005_BUNDLE,
  'cz-0006': CASE_0006_BUNDLE,
  'cz-0007': CASE_0007_BUNDLE,
  'cz-0008': CASE_0008_BUNDLE,
  'cz-0009': CASE_0009_BUNDLE,
  'cz-0010': CASE_0010_BUNDLE,
  'cz-0011': CASE_0011_BUNDLE,
  'cz-0012': CASE_0012_BUNDLE,
  'cz-0013': CASE_0013_BUNDLE,
  'cz-0014': CASE_0014_BUNDLE,
  'cz-0015': CASE_0015_BUNDLE,
  'cz-0016': CASE_0016_BUNDLE,
  'cz-0017': CASE_0017_BUNDLE,
  'cz-0018': CASE_0018_BUNDLE,
  'cz-0019': CASE_0019_BUNDLE,
  'cz-0020': CASE_0020_BUNDLE,
}

export const CASE_LIST: GenericCaseBundle[] = [
  CASE_0001_BUNDLE,
  CASE_0002_BUNDLE,
  CASE_0003_BUNDLE,
  CASE_0004_BUNDLE,
  CASE_0005_BUNDLE,
  CASE_0006_BUNDLE,
  CASE_0007_BUNDLE,
  CASE_0008_BUNDLE,
  CASE_0009_BUNDLE,
  CASE_0010_BUNDLE,
  CASE_0011_BUNDLE,
  CASE_0012_BUNDLE,
  CASE_0013_BUNDLE,
  CASE_0014_BUNDLE,
  CASE_0015_BUNDLE,
  CASE_0016_BUNDLE,
  CASE_0017_BUNDLE,
  CASE_0018_BUNDLE,
  CASE_0019_BUNDLE,
  CASE_0020_BUNDLE,
]

export function isValidCaseKey(value: unknown): value is CaseKey {
  return typeof value === 'string' && value in CASE_BUNDLES
}

export function getCaseBundle(caseKey: CaseKey): GenericCaseBundle {
  return CASE_BUNDLES[caseKey] ?? CASE_0001_BUNDLE
}

export type StageEvaluation = InvestigationStage & {
  unlocked: boolean
  completed: boolean
}

export function computeInvestigationStages(
  bundle: GenericCaseBundle,
  progress: {
    explored: string[]
    discovered: string[]
    inspectedClues: string[]
    interviewedCharacters: string[]
  },
): { stages: StageEvaluation[]; currentStage: StageEvaluation | null } {
  if (!bundle.stages || bundle.stages.length === 0) {
    return { stages: [], currentStage: null }
  }

  const meets = (s: InvestigationStage) => {
    if (s.requiredClues && !s.requiredClues.every((id) => progress.discovered.includes(id))) {
      return false
    }
    if (s.requiredAnyClues && !s.requiredAnyClues.some((id) => progress.discovered.includes(id))) {
      return false
    }
    if (s.requiredLocations && !s.requiredLocations.every((loc) => progress.explored.includes(loc))) {
      return false
    }
    if (typeof s.minInterviewed === 'number' && progress.interviewedCharacters.length < s.minInterviewed) {
      return false
    }
    if (typeof s.minInspected === 'number' && progress.inspectedClues.length < s.minInspected) {
      return false
    }
    return true
  }

  const stages: StageEvaluation[] = bundle.stages.map((s) => {
    const unlocked = meets(s)
    return {
      ...s,
      unlocked,
      completed: unlocked,
    }
  })

  // Current active stage = highest unlocked stage, defaulting to stage 1
  const currentStage =
    [...stages].reverse().find((s) => s.unlocked) ?? stages[0] ?? null

  return { stages, currentStage }
}
