import { CASE_0001_BUNDLE } from './cz-0001'
import { CASE_0002_BUNDLE } from './cz-0002/data'
import { CASE_0003_BUNDLE } from './cz-0003/data'
import { CASE_0004_BUNDLE } from './cz-0004/data'
import { CASE_0005_BUNDLE } from './cz-0005/data'
import { CASE_0006_BUNDLE } from './cz-0006/data'
import type { CaseKey, GenericCaseBundle, InvestigationStage } from './types'

export const CASE_BUNDLES: Record<CaseKey, GenericCaseBundle> = {
  'cz-0001': CASE_0001_BUNDLE,
  'cz-0002': CASE_0002_BUNDLE,
  'cz-0003': CASE_0003_BUNDLE,
  'cz-0004': CASE_0004_BUNDLE,
  'cz-0005': CASE_0005_BUNDLE,
  'cz-0006': CASE_0006_BUNDLE,
}

export const CASE_LIST: GenericCaseBundle[] = [
  CASE_0001_BUNDLE,
  CASE_0002_BUNDLE,
  CASE_0003_BUNDLE,
  CASE_0004_BUNDLE,
  CASE_0005_BUNDLE,
  CASE_0006_BUNDLE,
]

export function isValidCaseKey(value: unknown): value is CaseKey {
  return (
    value === 'cz-0001' ||
    value === 'cz-0002' ||
    value === 'cz-0003' ||
    value === 'cz-0004' ||
    value === 'cz-0005' ||
    value === 'cz-0006'
  )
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
